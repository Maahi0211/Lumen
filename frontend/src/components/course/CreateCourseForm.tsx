"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StepHeader } from "@/components/ui/StepHeader";
import { EASE_APPLE, rise, stagger } from "@/lib/motion";
import { CoursePreviewArt } from "./CoursePreviewArt";
import { RuleList } from "./RuleList";
import { TemplateSelector } from "./TemplateSelector";
import { improveToc } from "@/lib/api/courses";
import { ApiError } from "@/lib/api/client";
import { useCourseDraft } from "@/lib/state/course-draft";
import type { TocItem } from "@/lib/types/course";

export function CreateCourseForm() {
  const router = useRouter();
  const { draft, hydrated, update } = useCourseDraft();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2200);
    return () => window.clearTimeout(timer);
  }, [saved]);

  const canContinue =
    hydrated && draft.courseTitle.trim().length > 0 && draft.targetAudience.trim().length > 0;

  /**
   * Continue asks the backend to draft a starting table of contents from the
   * title, audience and template, then hands it to the TOC screen for the user
   * to customise. The course itself is created when they press Generate, so the
   * edited TOC is what the backend stores.
   */
  const handleContinue = async () => {
    if (!canContinue || busy) return;
    setBusy(true);
    setError(null);
    try {
      let toc: TocItem[] = draft.toc;
      if (toc.length === 0) {
        const suggestion = await improveToc({
          course_title: draft.courseTitle.trim(),
          toc: [],
          audience: draft.targetAudience.trim(),
          template: draft.template,
          dos: draft.dos,
          donts: draft.donts,
        });
        toc = suggestion.suggested_toc.map((item) => ({
          title: item.title,
          sections: item.sections ?? [],
          notes: item.notes ?? "",
        }));
      }
      update({ toc });
      router.push("/toc");
    } catch (caught) {
      // A failed draft must not block the user - they can build the TOC by hand.
      const message =
        caught instanceof ApiError ? caught.message : "Could not draft a table of contents.";
      setError(`${message} You can add chapters manually on the next step.`);
      update({ toc: draft.toc });
      router.push("/toc");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <StepHeader
        step={1}
        title="Create a course."
        subtitle="Tell Lumen what you want to teach. It handles the research, writing and design."
      >
        <Button variant="outline" size="sm" onClick={() => setSaved(true)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={saved ? "saved" : "idle"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="inline-flex items-center gap-1.5"
            >
              {saved ? <Check size={13} className="text-success" strokeWidth={3} /> : <Save size={13} />}
              {saved ? "Draft saved" : "Save draft"}
            </motion.span>
          </AnimatePresence>
        </Button>
      </StepHeader>

      <div className="mt-10 grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: EASE_APPLE, delay: 0.2 }}
          className="hidden lg:block"
        >
          <div className="sticky top-24">
            <CoursePreviewArt />
          </div>
        </motion.div>

        <motion.div
          variants={stagger(0.07, 0.15)}
          initial="hidden"
          animate="show"
          className="space-y-5"
        >
          <motion.div variants={rise} className="panel space-y-5 p-6">
            <div>
              <label
                htmlFor="course-title"
                className="mb-2 block text-[13px] font-medium text-ink-700"
              >
                Course title
              </label>
              <input
                id="course-title"
                className="field text-[17px] font-medium"
                value={draft.courseTitle}
                onChange={(event) => update({ courseTitle: event.target.value })}
                placeholder="Mastering Python Programming"
              />
            </div>

            <div>
              <label
                htmlFor="target-audience"
                className="mb-2 block text-[13px] font-medium text-ink-700"
              >
                Target audience
              </label>
              <input
                id="target-audience"
                className="field"
                value={draft.targetAudience}
                onChange={(event) => update({ targetAudience: event.target.value })}
                placeholder="Beginners to intermediate developers who want to master Python."
              />
            </div>
          </motion.div>

          <motion.div variants={rise} className="grid gap-4 sm:grid-cols-2">
            <RuleList
              label="Do's"
              tone="do"
              items={draft.dos}
              onChange={(dos) => update({ dos })}
              placeholder="Add a do…"
            />
            <RuleList
              label="Don'ts"
              tone="dont"
              items={draft.donts}
              onChange={(donts) => update({ donts })}
              placeholder="Add a don't…"
            />
          </motion.div>

          <motion.div variants={rise}>
            <p className="mb-3 text-[13px] font-medium text-ink-700">Template</p>
            <TemplateSelector
              value={draft.template}
              onChange={(template) => update({ template })}
            />
          </motion.div>

          <AnimatePresence>
            {error ? (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-[14px] bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
              >
                {error}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <motion.div variants={rise} className="flex items-center justify-end gap-4 pt-2">
            {!canContinue && hydrated ? (
              <p className="text-[13px] text-ink-400">Add a title and audience to continue.</p>
            ) : null}
            <Button size="lg" onClick={handleContinue} disabled={!canContinue || busy}>
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Drafting outline…
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
