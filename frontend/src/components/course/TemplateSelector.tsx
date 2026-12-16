"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { Code2, Users } from "lucide-react";
import type { TemplateKind } from "@/lib/types/course";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

interface TemplateOption {
  kind: TemplateKind;
  name: string;
  description: string;
  Icon: typeof Code2;
}

/** The backend exposes exactly these two templates - nothing else. */
const TEMPLATES: TemplateOption[] = [
  {
    kind: "technical",
    name: "Technical",
    description: "Programming, AI/ML, engineering and other technical courses",
    Icon: Code2,
  },
  {
    kind: "non_technical",
    name: "Non-Technical",
    description: "Business, marketing, leadership and other non-technical courses",
    Icon: Users,
  },
];

interface TemplateSelectorProps {
  value: TemplateKind;
  onChange: (value: TemplateKind) => void;
}

export function TemplateSelector({ value, onChange }: TemplateSelectorProps) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label="Choose Template" className="grid gap-4 sm:grid-cols-2">
      {TEMPLATES.map(({ kind, name, description, Icon }) => {
        const selected = value === kind;
        return (
          <motion.button
            key={kind}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(kind)}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.98 }}
            transition={SPRING}
            className="relative rounded-card bg-white p-5 text-left shadow-card ring-1 ring-black/[0.06] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
          >
            {selected ? (
              <motion.span
                layoutId={`template-ring-${id}`}
                transition={SPRING}
                className="absolute inset-0 rounded-card bg-brand-50/60 ring-2 ring-brand-600"
              />
            ) : null}
            <span className="relative flex items-start gap-3.5">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-colors duration-300",
                  selected ? "bg-brand-600 text-white" : "bg-black/[0.05] text-ink-500",
                )}
              >
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  {name}
                </span>
                <span className="mt-1 block text-[13px] leading-[1.45] text-ink-500">
                  {description}
                </span>
              </span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
