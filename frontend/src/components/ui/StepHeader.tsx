"use client";

import { motion } from "framer-motion";
import { EASE_APPLE } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

interface StepHeaderProps {
  step: number;
  title: string;
  subtitle?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Large Apple-style page title with a quiet step eyebrow. */
export function StepHeader({ step, title, subtitle, className, children }: StepHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_APPLE }}
          className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand-600"
        >
          Step {step} of 4
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: EASE_APPLE, delay: 0.05 }}
          className="mt-1 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[40px]"
        >
          {title}
        </motion.h1>
        {subtitle ? (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_APPLE, delay: 0.12 }}
            className="mt-2 text-[17px] leading-snug text-ink-500"
          >
            {subtitle}
          </motion.p>
        ) : null}
      </div>
      {children ? <div className="flex shrink-0 items-center gap-2">{children}</div> : null}
    </div>
  );
}
