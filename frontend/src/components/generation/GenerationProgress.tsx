"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StepHeader } from "@/components/ui/StepHeader";
import { ProgressRing } from "./ProgressRing";
import { StageList } from "./StageList";
import { getCourse } from "@/lib/api/courses";
import { cancelGeneration, generateCourse } from "@/lib/api/generation";
import { ApiError } from "@/lib/api/client";
import { deriveStages, formatEta } from "@/lib/generation/stages";
import { useCourseDraft } from "@/lib/state/course-draft";
import type { CourseDetail, GenerateRequest } from "@/lib/types/course";

const POLL_INTERVAL_MS = 2000;

export function GenerationProgress({ courseId }: { courseId: string }) {
  const router = useRouter();
  const { update } = useCourseDraft();
  const [detail, setDetail] = useState<CourseDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const startedRef = useRef(false);

  const view = useMemo(() => deriveStages(detail), [detail]);

  /** Fired once per course; a reload just resumes polling. */
  const start = useCallback(
    async (force: boolean, payload: GenerateRequest = {}) => {
      const flag = `course-creator:generating:${courseId}`;
      if (!force && window.sessionStorage.getItem(flag) === "1") return;
      window.sessionStorage.setItem(flag, "1");
      try {
        await generateCourse(courseId, payload);
      } catch (caught) {
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Generation could not be completed. See the backend logs for details.",
        );
      }
    },
    [courseId],
  );

  // Poll the real course record for progress.
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const poll = async () => {
      try {
        const next = await getCourse(courseId, controller.signal);
        if (cancelled) return;
        setDetail(next);
        update({ courseId: next.course.course_id, documentId: next.course.document_id });
        if (!startedRef.current) {
          startedRef.current = true;
          // A cancelled run only restarts when the user asks for it.
          if (next.course.status !== "ready" && next.course.run?.state !== "cancelled") {
            void start(false);
          }
        }
      } catch (caught) {
        if (cancelled || caught instanceof DOMException) return;
        setError(caught instanceof ApiError ? caught.message : "Lost contact with the backend.");
      }
    };

    void poll();
    const timer = window.setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(timer);
    };
    // `update` is stable via useCallback in the provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, start]);

  const documentId = detail?.course.document_id;
  /**
   * The backend saves the document after every chapter, so the editor is usable
   * long before the whole course is finished. Offer it as soon as it exists.
   */
  const canOpenEditor = view.documentReady && Boolean(documentId);

  // Auto-navigate only when the run is actually complete.
  useEffect(() => {
    if (!view.finished || !documentId) return;
    const timer = window.setTimeout(() => router.push(`/editor/${documentId}`), 900);
    return () => window.clearTimeout(timer);
  }, [view.finished, documentId, router]);

  const handleRetry = async () => {
    setRetrying(true);
    setError(null);
    await start(true, { force: true });
    setRetrying(false);
  };

  const handleResume = async () => {
    setRetrying(true);
    setError(null);
    await start(true, { resume: true });
    setRetrying(false);
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelGeneration(courseId);
      setDetail(await getCourse(courseId));
    } catch (caught) {
      // 409: the run ended before the click landed; polling shows how.
      if (!(caught instanceof ApiError && caught.status === 409)) {
        setError(caught instanceof ApiError ? caught.message : "Could not cancel generation.");
      }
    }
    setCancelling(false);
  };

  return (
    <section>
      <StepHeader
        step={3}
        title="Writing your course."
        subtitle="This takes a few minutes. You can leave this page; Lumen keeps working."
      />

      <div className="panel mt-10 grid items-center gap-10 p-8 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.15fr)] md:p-12">
        <div className="flex flex-col items-center justify-center py-4 text-center">
          <ProgressRing percent={view.percent} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${view.currentLabel}-${view.currentDetail}`}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col items-center"
            >
          <p className="mt-8 text-[19px] font-semibold tracking-[-0.02em] text-ink">
            {view.currentLabel}
            {view.currentDetailIsTitle ? "—" : ""}
          </p>
          {view.currentDetail ? (
            <p
              className={
                view.currentDetailIsTitle
                  ? "mt-1 max-w-[260px] text-[15px] font-medium text-ink"
                  : "mt-1 text-[14px] text-ink-500"
              }
            >
              {view.currentDetail}
            </p>
          ) : null}
            </motion.div>
          </AnimatePresence>
          {!view.finished && !view.cancelled && formatEta(view.etaSeconds) ? (
            <p className="mt-3 text-[13px] text-ink-400">{formatEta(view.etaSeconds)}</p>
          ) : null}
        </div>

        <div className="hidden h-full min-h-[240px] w-px bg-black/[0.07] md:block" aria-hidden />

        <div className="md:pl-4">
          <StageList stages={view.stages} />
        </div>
      </div>

      {error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card bg-red-50 px-5 py-4">
          <p className="text-[14px] text-red-800">{error}</p>
          <Button variant="outline" size="sm" onClick={handleRetry} disabled={retrying}>
            <RotateCcw size={13} />
            {retrying ? "Retrying…" : "Retry generation"}
          </Button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card bg-brand-50 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <motion.span animate={{ rotate: [0, 15, 0] }} transition={{ duration: 3, repeat: Infinity }} className="mt-[1px] flex shrink-0 text-brand-600"><Sparkles size={16} aria-hidden /></motion.span>
            <p className="text-[14px] leading-[1.5] text-ink-700">
              {view.finished ? (
                <>
                  Your course is ready.
                  <br />
                  Opening the editor…
                </>
              ) : view.cancelled ? (
                <>
                  Generation was cancelled.
                  <br />
                  Finished chapters are kept — resume to write the rest.
                </>
              ) : canOpenEditor ? (
                <>
                  The first chapters are ready to edit.
                  <br />
                  You can start now — the rest will appear as they finish.
                </>
              ) : (
                <>
                  Our AI is researching, writing and designing your course…
                  <br />
                  It will open automatically when it&apos;s ready.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {view.cancellable ? (
              <Button variant="outline" size="sm" onClick={handleCancel} disabled={cancelling}>
                <X size={13} />
                {cancelling ? "Cancelling…" : "Cancel generation"}
              </Button>
            ) : null}
            {view.cancelled ? (
              <Button variant="outline" size="sm" onClick={handleResume} disabled={retrying}>
                <RotateCcw size={13} />
                {retrying ? "Resuming…" : "Resume generation"}
              </Button>
            ) : null}
            {canOpenEditor && documentId ? (
              <Button onClick={() => router.push(`/editor/${documentId}`)}>
                {view.finished ? "Open editor" : "Start editing"}
                <ArrowRight size={13} />
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {detail?.course.warnings.length ? (
        <ul className="mt-3 space-y-1">
          {detail.course.warnings.map((warning, index) => (
            <li key={index} className="text-[12.5px] text-amber-700">
              {warning}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
