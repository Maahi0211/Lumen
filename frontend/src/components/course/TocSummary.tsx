"use client";

import { motion } from "framer-motion";
import { Lightbulb } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { EASE_APPLE } from "@/lib/motion";
import { displayPages, type CourseEstimate } from "@/lib/utils/estimate";

/** Right-hand summary card on the outline screen. */
export function TocSummary({ estimate }: { estimate: CourseEstimate }) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.8, ease: EASE_APPLE, delay: 0.2 }}
      className="space-y-3 lg:sticky lg:top-24 lg:self-start"
    >
      <div className="panel px-6 py-7">
        <div className="flex items-baseline gap-2">
          <AnimatedNumber
            value={estimate.chapters}
            className="text-[56px] font-semibold leading-none tracking-[-0.04em] text-ink"
          />
          <span className="text-[15px] font-medium text-ink-500">
            {estimate.chapters === 1 ? "chapter" : "chapters"}
          </span>
        </div>
        <p className="mt-2 text-[14px] text-ink-500">
          <AnimatedNumber value={estimate.sections} className="font-semibold text-ink" />{" "}
          {estimate.sections === 1 ? "section" : "sections"}
        </p>

        <dl className="mt-6 space-y-4 border-t border-black/[0.06] pt-5">
          <div>
            <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-ink-400">
              Estimated length
            </dt>
            <dd className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">
              {displayPages(estimate.pages)}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-ink-400">
              Reading time
            </dt>
            <dd className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">
              {estimate.pages > 0 ? `${estimate.hoursLow}–${estimate.hoursHigh} hours` : "—"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex items-start gap-2.5 rounded-card bg-brand-50 px-4 py-3.5">
        <Lightbulb size={15} className="mt-[1px] shrink-0 text-brand-600" aria-hidden />
        <p className="text-[13px] leading-[1.5] text-ink-700">
          Drag &amp; drop to reorder chapters and sections.
        </p>
      </div>
    </motion.aside>
  );
}
