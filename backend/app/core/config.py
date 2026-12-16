"""Application settings. Everything is environment driven - no secrets in code."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ResearchMode = Literal["fast", "deep"]
WritingMode = Literal["parallel", "sequential"]
Provider = Literal["openai", "gemini", "grok", "claude", "claude_code"]
ProviderSetting = Literal["auto", "openai", "gemini", "grok", "claude", "claude_code"]


class ProviderSpec:
    """What a provider's OpenAI-compatible endpoint can do, plus model presets."""

    def __init__(
        self,
        *,
        base_url: str | None,
        responses_api: bool,
        json_schema: bool,
        strong: str,
        fast: str,
        image: str,
        image_size: bool,
    ) -> None:
        self.base_url = base_url
        self.responses_api = responses_api  # web-search research via /responses
        self.json_schema = json_schema  # native response_format=json_schema
        self.strong = strong
        self.fast = fast
        self.image = image  # "" = provider has no image endpoint
        self.image_size = image_size  # whether images.generate accepts `size`


PROVIDERS: dict[str, ProviderSpec] = {
    # OpenAI models come from the individual *_MODEL settings, not these presets.
    "openai": ProviderSpec(
        base_url=None, responses_api=True, json_schema=True,
        strong="", fast="", image="", image_size=True,
    ),
    "gemini": ProviderSpec(
        base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
        responses_api=False, json_schema=True,
        strong="gemini-3.8-flash", fast="gemini-3.5-flash",
        # imagen isn't offered on current keys; set LLM_IMAGE_MODEL to enable images.
        image="", image_size=False,
    ),
    "grok": ProviderSpec(
        base_url="https://api.x.ai/v1",
        responses_api=True, json_schema=True,
        strong="grok-4", fast="grok-4-fast-non-reasoning",
        image="grok-2-image", image_size=False,
    ),
    "claude": ProviderSpec(
        base_url="https://api.anthropic.com/v1/",
        responses_api=False, json_schema=False,
        strong="claude-sonnet-5-5", fast="claude-haiku-5-5",
        image="", image_size=False,
    ),
    # The local `claude` CLI (no API key). Models are CLI aliases.
    "claude_code": ProviderSpec(
        base_url=None, responses_api=False, json_schema=False,
        strong="sonnet", fast="haiku", image="", image_size=False,
    ),
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Works whether uvicorn is started from backend/ or the project root;
        # later files win, so backend/.env overrides the root .env.
        env_file=(
            Path(__file__).resolve().parents[3] / ".env",
            Path(__file__).resolve().parents[2] / ".env",
        ),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
        protected_namespaces=(),
        populate_by_name=True,
    )

    # --- Provider -----------------------------------------------------------
    #  auto   - use the first provider that has a key (openai, claude, gemini, grok)
    #  or pin one explicitly. Non-OpenAI providers are reached through their
    #  OpenAI-compatible endpoints and use model presets (see PROVIDERS); override
    #  them with LLM_STRONG_MODEL / LLM_FAST_MODEL / LLM_IMAGE_MODEL.
    ai_provider: ProviderSetting = "auto"
    llm_strong_model: str | None = None  # writer, editor, fallback
    llm_fast_model: str | None = None  # planner, reviewer, research
    llm_image_model: str | None = None

    # --- Claude Code mode (AI_PROVIDER=claude_code) --------------------------
    claude_code_bin: str = ""  # path to `claude`; empty = look it up on PATH
    claude_code_sandbox: bool = True  # empty temp cwd, all tools off, no session saved
    claude_code_parallel: int = Field(default=4, ge=1, le=16)  # concurrent CLI runs
    claude_code_timeout: float = 600.0

    gemini_api_key: str = Field(
        default="", validation_alias=AliasChoices("gemini_api_key", "google_api_key")
    )
    grok_api_key: str = Field(
        default="", validation_alias=AliasChoices("grok_api_key", "xai_api_key")
    )
    claude_api_key: str = Field(
        default="", validation_alias=AliasChoices("claude_api_key", "anthropic_api_key")
    )

    # --- OpenAI -------------------------------------------------------------
    openai_api_key: str = ""
    openai_base_url: str | None = None

    # Authoring quality matters most for the writer; planning, reviewing and
    # note-shaping are judgement/formatting tasks that a faster tier handles
    # well. If a configured model is unavailable the client falls back to
    # `fallback_model` once, so an aggressive default cannot break a deployment.
    writer_model: str = "gpt-5"
    editor_model: str = "gpt-5"
    planner_model: str = "gpt-5-mini"
    reviewer_model: str = "gpt-5-mini"
    research_model: str = "gpt-5-mini"
    deep_research_model: str = "o4-mini-deep-research"
    fallback_model: str = "gpt-5"
    image_model: str = "gpt-image-1"
    image_size: str = "1024x1024"

    # --- pipeline behaviour -------------------------------------------------
    research_mode: ResearchMode = "fast"
    #  parallel  - chapters are written concurrently against the blueprint's
    #              planned summaries (fast; the default)
    #  sequential- each chapter waits for the previous chapter's real summary
    #              (slow; kept for A/B comparison of continuity quality)
    writing_mode: WritingMode = "parallel"
    #  One extra cheap call after a parallel run that checks for repetition and
    #  broken transitions across chapters.
    continuity_pass: bool = True
    #  Ask the search-enabled call for structured output directly instead of
    #  shaping the notes in a second call.
    single_call_research: bool = True
    #  On review failure, rewrite only the offending blocks rather than the
    #  whole chapter.
    surgical_revision: bool = True
    max_review_revisions: int = Field(default=1, ge=0, le=3)
    #  Trim the context handed to the writer / reviewer: input size is latency.
    research_context_chars: int = Field(default=6000, ge=1000, le=40000)
    reviewer_context_chars: int = Field(default=20000, ge=2000, le=120000)

    #  --- speed / call-count levers (defaults keep the original behaviour) ---
    #  Run the per-chapter reviewer (+ revision loop). Off saves 1-3 serial calls
    #  per chapter at the cost of the automated quality gate.
    enable_review: bool = True
    #  Providers without a hosted web-search tool (Gemini, Claude) can only do
    #  "research" from the model's own memory, which is a wasted serial stage.
    skip_ungrounded_research: bool = False
    #  Cap on generated images per course (0 = no cap). One API call each.
    max_images: int = Field(default=0, ge=0, le=200)
    #  Passed as `reasoning_effort` to chat calls (minimal|low|medium|high|none).
    #  Thinking models are the main source of latency; dropped automatically if
    #  the model rejects it.
    reasoning_effort: str | None = None

    #  PDF export engine. reportlab = pure Python, no browser to install (default);
    #  chromium = Playwright/Chromium, pixel-faithful to the HTML/CSS.
    pdf_engine: Literal["reportlab", "chromium"] = "reportlab"

    mock_openai: bool = False
    #  Test-only: makes the offline mock client wait, so concurrency behaviour
    #  can be measured without an API key. Never set this in production.
    mock_latency_ms: int = Field(default=0, ge=0, le=10000)
    enable_image_generation: bool = True

    # --- concurrency --------------------------------------------------------
    #  Per-phase limits; 0 means "use max_concurrency". Each phase gets its own
    #  adaptive limiter that halves itself when the provider returns 429.
    max_concurrency: int = Field(default=6, ge=1, le=32)
    research_concurrency: int = Field(default=0, ge=0, le=32)
    writer_concurrency: int = Field(default=0, ge=0, le=32)
    image_concurrency: int = Field(default=0, ge=0, le=32)
    request_timeout: float = 900.0
    max_call_retries: int = Field(default=4, ge=1, le=8)

    # --- Storage / misc -----------------------------------------------------
    data_dir: Path = Path("data")
    log_level: str = "INFO"
    app_name: str = "Lumen - AI Course Studio API"
    app_version: str = "0.2.0"

    # --- derived ------------------------------------------------------------
    def _key_for(self, provider: str) -> str:
        return {
            "openai": self.openai_api_key,
            "gemini": self.gemini_api_key,
            "grok": self.grok_api_key,
            "claude": self.claude_api_key,
            "claude_code": "",  # signed-in CLI, no key
        }[provider].strip()

    @property
    def provider(self) -> Provider:
        if self.ai_provider != "auto":
            return self.ai_provider
        for name in ("openai", "claude", "gemini", "grok"):
            if self._key_for(name):
                return name  # type: ignore[return-value]
        return "openai"

    @property
    def provider_spec(self) -> ProviderSpec:
        return PROVIDERS[self.provider]

    @property
    def active_api_key(self) -> str:
        return self._key_for(self.provider)

    @property
    def active_base_url(self) -> str | None:
        if self.provider == "openai":
            return self.openai_base_url
        return self.provider_spec.base_url

    @model_validator(mode="after")
    def _apply_provider_models(self) -> "Settings":
        """Non-OpenAI providers get their own model names instead of the gpt-* ones."""
        if self.provider == "openai":
            return self
        spec = self.provider_spec
        strong = self.llm_strong_model or spec.strong
        fast = self.llm_fast_model or spec.fast
        self.writer_model = self.editor_model = self.fallback_model = strong
        self.planner_model = self.reviewer_model = self.research_model = fast
        self.deep_research_model = fast
        self.image_model = self.llm_image_model or spec.image
        return self

    @property
    def use_mock_ai(self) -> bool:
        """Mock client is used explicitly, or implicitly when no key is configured."""
        if self.mock_openai:
            return True
        return not self.active_api_key and self.provider != "claude_code"

    @property
    def courses_dir(self) -> Path:
        return self.data_dir / "courses"

    @property
    def index_dir(self) -> Path:
        return self.data_dir / "index"

    def concurrency_for(self, phase: str) -> int:
        override = {
            "research": self.research_concurrency,
            "writer": self.writer_concurrency,
            "image": self.image_concurrency,
        }.get(phase, 0)
        return override or self.max_concurrency


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


def reset_settings_cache() -> None:
    """Used by tests after mutating the environment."""
    get_settings.cache_clear()
