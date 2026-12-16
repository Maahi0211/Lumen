"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

interface RuleListProps {
  label: string;
  tone: "do" | "dont";
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
}

/**
 * The Do's / Don'ts cards. Rows are editable in place and the user can add or
 * remove as many as they like, which is what the backend expects (`dos`/`donts`).
 */
export function RuleList({ label, tone, items, onChange, placeholder }: RuleListProps) {
  const [draft, setDraft] = useState("");
  const isDo = tone === "do";

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    onChange([...items, value]);
    setDraft("");
  };

  return (
    <div className="panel p-5">
      <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{label}</p>

      <ul className="mt-3 space-y-1.5">
        <AnimatePresence initial={false}>
          {items.map((item, index) => (
            <motion.li
              key={index}
              layout
              initial={{ opacity: 0, height: 0, x: -10 }}
              animate={{ opacity: 1, height: "auto", x: 0 }}
              exit={{ opacity: 0, height: 0, x: 14 }}
              transition={SPRING}
              className="group flex items-start gap-2 overflow-hidden"
            >
              <span
                className={cn(
                  "mt-[5px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                  isDo ? "bg-success/15 text-success" : "bg-danger/15 text-danger",
                )}
                aria-hidden
              >
                {isDo ? <Check size={10} strokeWidth={3.5} /> : <X size={10} strokeWidth={3.5} />}
              </span>
              <input
                value={item}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = event.target.value;
                  onChange(next);
                }}
                aria-label={`${label} item ${index + 1}`}
                className="min-w-0 flex-1 rounded-[6px] bg-transparent px-1 py-0.5 text-[13.5px] leading-5 text-ink-700 outline-none transition-colors focus:bg-black/[0.04]"
              />
              <IconButton
                tone="danger"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              >
                <X size={12} />
              </IconButton>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <div className="mt-3 flex items-center gap-2 rounded-full bg-black/[0.045] py-1 pl-3.5 pr-1 transition-colors focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-500/15">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          aria-label={`Add ${label} item`}
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink-700 outline-none placeholder:text-ink-300"
        />
        <IconButton
          onClick={add}
          aria-label={`Add to ${label}`}
          disabled={!draft.trim()}
          className="h-7 w-7 bg-brand-600 text-white hover:bg-brand-700 hover:text-white"
        >
          <Plus size={14} />
        </IconButton>
      </div>
    </div>
  );
}
