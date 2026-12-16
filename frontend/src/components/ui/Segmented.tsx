"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** iOS-style segmented control with a sliding thumb. */
export function Segmented<T extends string>({ value, options, onChange }: SegmentedProps<T>) {
  const id = useId();
  return (
    <div className="inline-flex rounded-full bg-black/[0.06] p-[3px]">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className="relative rounded-full px-4 py-1.5 text-[13px] font-medium"
        >
          {value === option.value ? (
            <motion.span
              layoutId={`seg-${id}`}
              transition={SPRING}
              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
            />
          ) : null}
          <span
            className={cn(
              "relative transition-colors",
              value === option.value ? "text-ink" : "text-ink-500",
            )}
          >
            {option.label}
          </span>
        </button>
      ))}
    </div>
  );
}
