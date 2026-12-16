"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { rise, SPRING_SNAPPY, stagger } from "@/lib/motion";
import { stageStatusLabel, type GenerationStage } from "@/lib/generation/stages";

function StageIcon({ status }: { status: GenerationStage["status"] }) {
  return (
    <span className="relative flex h-6 w-6 items-center justify-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={SPRING_SNAPPY}
          className="flex"
        >
          {status === "completed" ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success text-white">
              <Check size={13} strokeWidth={3.5} />
            </span>
          ) : status === "active" ? (
            <span className="relative flex h-6 w-6 items-center justify-center">
              <motion.span
                className="absolute inset-0 rounded-full bg-brand-500/30"
                animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
              />
              <motion.span
                className="h-6 w-6 rounded-full border-[2.5px] border-brand-600 border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
              />
            </span>
          ) : status === "failed" ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white">
              <X size={13} strokeWidth={3.5} />
            </span>
          ) : (
            <span className="h-6 w-6 rounded-full border-2 border-black/[0.12]" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function StageList({ stages }: { stages: GenerationStage[] }) {
  return (
    <motion.ol className="space-y-5" variants={stagger(0.07, 0.2)} initial="hidden" animate="show">
      {stages.map((stage) => (
        <motion.li key={stage.id} variants={rise} className="flex items-start gap-3.5">
          <span className="mt-[1px] shrink-0">
            <StageIcon status={stage.status} />
          </span>
          <div className="min-w-0">
            <p
              className={cn(
                "text-[16px] font-medium leading-tight tracking-[-0.01em] transition-colors duration-500",
                stage.status === "pending" ? "text-ink-300" : "text-ink",
              )}
            >
              {stage.label}
            </p>
            <p
              className={cn(
                "mt-1 text-[13px] transition-colors duration-500",
                stage.status === "active"
                  ? "text-brand-600"
                  : stage.status === "failed"
                    ? "text-danger"
                    : "text-ink-400",
              )}
            >
              {stageStatusLabel(stage)}
              {stage.detail ? ` · ${stage.detail}` : ""}
            </p>
          </div>
        </motion.li>
      ))}
    </motion.ol>
  );
}
