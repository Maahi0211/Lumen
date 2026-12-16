"""Claude Code mode: use the local `claude` CLI instead of any API key.

Selected with `AI_PROVIDER=claude_code`. Every model call becomes one headless
`claude -p` run, authenticated by whatever the CLI is already signed in with
(your Claude subscription), so no provider key is needed.

Sandboxing (CLAUDE_CODE_SANDBOX=true, the default): each run gets an empty
throwaway working directory, every tool disabled (`--tools ""`, so it can't read
files, run commands or browse), and no session saved to disk. It is a pure
text-in / text-out model call. `ANTHROPIC_API_KEY` is removed from the child's
environment so the CLI uses its own login rather than silently billing a key.

Limits: no image generation, and no web search (research is the model's own
knowledge), same as the `claude` API provider.
"""

from __future__ import annotations

import asyncio
import json
import os
import shutil
import subprocess
import tempfile
import time
from typing import Any, TypeVar

from pydantic import BaseModel, ValidationError

from app.core.config import Settings
from app.core.errors import AIServiceError
from app.core.logging import get_logger
from app.core.metrics import current_metrics
from app.services.openai_service import (
    OpenAIClient,
    ResearchResult,
    extract_json_object,
    schema_hint,
)

log = get_logger(__name__)

T = TypeVar("T", bound=BaseModel)


class ClaudeCodeClient(OpenAIClient):
    """Same interface as the API clients; transport is the `claude` CLI."""

    def __init__(self, settings: Settings | None = None) -> None:
        super().__init__(settings)
        # Each run is a whole CLI process - keep the number alive at once sane.
        self._slots = asyncio.Semaphore(self.settings.claude_code_parallel)
        self._bin: str | None = None

    # --- process plumbing -------------------------------------------------
    def _binary(self) -> str:
        if self._bin is None:
            configured = self.settings.claude_code_bin
            found = shutil.which(configured or "claude")
            if not found:
                raise AIServiceError(
                    "Claude Code mode needs the `claude` CLI on PATH "
                    "(or set CLAUDE_CODE_BIN to its full path), and you must be "
                    "signed in (run `claude` once)."
                )
            self._bin = found
        return self._bin

    def _run_sync(self, system: str, prompt: str, model: str) -> tuple[str, Any]:
        args = [
            self._binary(),
            "-p",
            "--output-format",
            "json",
            "--system-prompt",
            system,
            "--no-session-persistence",
        ]
        if model:
            args += ["--model", model]
        sandbox = self.settings.claude_code_sandbox
        if sandbox:
            args += ["--tools", ""]

        env = {k: v for k, v in os.environ.items() if k != "ANTHROPIC_API_KEY"}
        workdir = tempfile.mkdtemp(prefix="lumen-cc-") if sandbox else None
        try:
            proc = subprocess.run(  # noqa: S603 - fixed argv, no shell
                args,
                input=prompt,  # via stdin: avoids Windows command-line length limits
                capture_output=True,
                text=True,
                encoding="utf-8",
                timeout=self.settings.claude_code_timeout,
                env=env,
                cwd=workdir,
            )
        except subprocess.TimeoutExpired as exc:
            raise AIServiceError(
                f"claude CLI timed out after {self.settings.claude_code_timeout}s"
            ) from exc
        finally:
            if workdir:
                shutil.rmtree(workdir, ignore_errors=True)

        stdout = (proc.stdout or "").strip()
        try:
            data = json.loads(stdout)
        except json.JSONDecodeError:
            raise AIServiceError(
                f"claude CLI exited {proc.returncode} without JSON: "
                f"{(proc.stderr or stdout)[:400]}"
            ) from None
        if proc.returncode != 0 or data.get("is_error"):
            raise AIServiceError(f"claude CLI error: {str(data.get('result') or proc.stderr)[:400]}")
        return str(data.get("result") or ""), data.get("usage")

    async def _run(self, system: str, prompt: str, model: str) -> tuple[str, Any]:
        async with self._slots:
            return await asyncio.to_thread(self._run_sync, system, prompt, model)

    # --- AIClient ---------------------------------------------------------
    async def structured(
        self,
        *,
        schema: type[T],
        system: str,
        user: str,
        model: str | None = None,
        purpose: str = "",
        phase: str = "default",
        max_output_tokens: int | None = None,
    ) -> T:
        model_name = model or self.settings.writer_model
        label = f"structured[{purpose or schema.__name__}]"
        system_with_schema = (
            f"{system}\n\nReturn ONLY a single JSON object (no prose, no code fences) "
            f"that conforms to this JSON Schema:\n{schema_hint(schema)}"
        )
        started = time.perf_counter()
        metrics = current_metrics()
        if metrics:
            metrics.call_started()
        usage: Any = None
        retries = 0
        failed = True
        try:
            raw, retries = await self._with_retries(
                label, phase, lambda: self._run(system_with_schema, user, model_name)
            )
            raw, usage = raw
            try:
                result = schema.model_validate(extract_json_object(raw))
            except (ValidationError, AIServiceError) as exc:
                log.warning("%s: invalid payload, one repair pass: %s", label, exc)
                repair = (
                    f"{system_with_schema}\n\nYour previous answer was rejected:\n{exc}\n"
                    "Return corrected JSON only."
                )
                (raw, usage), extra = await self._with_retries(
                    label + ":repair", phase, lambda: self._run(repair, user, model_name)
                )
                retries += extra + 1
                try:
                    result = schema.model_validate(extract_json_object(raw))
                except (ValidationError, AIServiceError) as final_exc:
                    raise AIServiceError(
                        f"{label}: output failed validation twice: {final_exc}"
                    ) from final_exc
            failed = False
            return result
        finally:
            self._record(
                kind="structured",
                purpose=purpose or schema.__name__,
                model=f"claude-code:{model_name}",
                started=started,
                retries=retries,
                usage=_Usage(usage) if isinstance(usage, dict) else None,
                failed=failed,
            )
            if metrics:
                metrics.call_finished()

    async def research(
        self,
        *,
        prompt: str,
        deep: bool = False,
        system: str = "",
        schema: type[BaseModel] | None = None,
        phase: str = "research",
    ) -> ResearchResult:
        started = time.perf_counter()
        metrics = current_metrics()
        if metrics:
            metrics.call_started()
        model_name = self.settings.research_model
        instructions = system or "You are a meticulous research assistant."
        if schema is not None and self.settings.single_call_research:
            instructions += (
                "\n\nReturn ONLY a single JSON object (no prose, no code fences) "
                f"that conforms to this JSON Schema:\n{schema_hint(schema)}"
            )
        else:
            schema = None
        usage: Any = None
        retries = 0
        try:
            (text, usage), retries = await self._with_retries(
                "research", phase, lambda: self._run(instructions, prompt, model_name)
            )
            payload: dict[str, Any] | None = None
            if schema is not None:
                try:
                    payload = extract_json_object(text)
                except AIServiceError:
                    payload = None
            return ResearchResult(
                text=text, citations=[], model=f"claude-code:{model_name}",
                mode="fast", structured=payload,
            )
        finally:
            self._record(
                kind="research",
                purpose="research[claude-code]",
                model=f"claude-code:{model_name}",
                started=started,
                retries=retries,
                usage=_Usage(usage) if isinstance(usage, dict) else None,
            )
            if metrics:
                metrics.call_finished()

    async def image(self, *, prompt: str, size: str | None = None, phase: str = "image") -> bytes:
        raise AIServiceError("Claude Code mode cannot generate images")

    @staticmethod
    def _is_retryable(exc: Exception) -> bool:
        # Retry CLI hiccups (rate limits / transient overload), not bad config.
        text = str(exc).lower()
        return any(m in text for m in ("overloaded", "rate limit", "529", "503", "timed out"))


class _Usage:
    """Adapts the CLI's usage dict to the attribute names `_record` reads."""

    def __init__(self, data: dict[str, Any]) -> None:
        self.input_tokens = int(data.get("input_tokens") or 0)
        self.output_tokens = int(data.get("output_tokens") or 0)
