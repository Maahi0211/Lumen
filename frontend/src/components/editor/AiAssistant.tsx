"use client";

import { forwardRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Send, Sparkles } from "lucide-react";
import { blockSummary } from "@/lib/editor/blocks";
import { useEditor } from "@/lib/editor/store";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

const SUGGESTIONS = [
  "Make it simpler",
  "Add a real-world example",
  "Expand explanation",
  "Improve this section",
  "Make it more professional",
  "Add an exercise",
  "Make this quiz harder",
];

interface AiAssistantProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (instruction: string) => void;
  busy: boolean;
  message: string | null;
  error: string | null;
}

export const AiAssistant = forwardRef<HTMLInputElement, AiAssistantProps>(
  function AiAssistant({ value, onChange, onSubmit, busy, message, error }, ref) {
    const editor = useEditor();
    const selected = editor.selectedBlocks;
    const hasSelection = selected.length > 0;

    const submit = (instruction: string) => {
      const text = instruction.trim();
      if (!text || !hasSelection || busy) return;
      onSubmit(text);
    };

    return (
      <div className="glass relative z-10 border-t border-black/[0.06] px-5 py-4">
        <div className="flex items-center gap-2">
          <motion.span animate={busy ? { rotate: 360 } : { rotate: 0 }} transition={busy ? { duration: 1.4, repeat: Infinity, ease: "linear" } : SPRING} className="flex"><Sparkles size={14} className="text-brand-600" aria-hidden /></motion.span>
          <p className="text-[13px] font-semibold text-ink">Ask Lumen</p>
          <AnimatePresence mode="wait" initial={false}>
            {hasSelection ? (
              <motion.span
                key="sel"
                initial={{ opacity: 0, scale: 0.9, x: -6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="truncate rounded-full bg-brand-100 px-2.5 py-0.5 text-[11.5px] font-medium text-brand-700"
              >
                {selected.length === 1
                  ? blockSummary(selected[0])
                  : `${selected.length} blocks selected`}
              </motion.span>
            ) : (
              <motion.span
                key="none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[11.5px] text-ink-400"
              >
                Select a block to edit it
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <motion.button
              key={suggestion}
              whileHover={hasSelection && !busy ? { y: -2 } : undefined}
              whileTap={hasSelection && !busy ? { scale: 0.94 } : undefined}
              type="button"
              disabled={!hasSelection || busy}
              onClick={() => submit(suggestion)}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] transition-colors",
                hasSelection && !busy
                  ? "bg-black/[0.05] text-ink-700 hover:bg-brand-100 hover:text-brand-700"
                  : "cursor-not-allowed bg-black/[0.03] text-ink-300",
              )}
            >
              {suggestion}
            </motion.button>
          ))}
        </div>

        <form
          className="mt-2.5 flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit(value);
          }}
        >
          <input
            ref={ref}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={!hasSelection || busy}
            placeholder={
              hasSelection
                ? "Describe the change…"
                : "Select a block on the page to start"
            }
            className="field h-10 flex-1 rounded-full px-4 text-[13.5px] disabled:text-ink-300"
          />
          <motion.button
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.06 }}
            type="submit"
            aria-label="Send instruction"
            disabled={!hasSelection || busy || !value.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          </motion.button>
        </form>

        <AnimatePresence initial={false}>
          {error || message ? (
            <motion.p
              key={error ?? message}
              initial={{ opacity: 0, height: 0, y: 6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={SPRING}
              className={cn(
                "mt-3 overflow-hidden rounded-[12px] px-3.5 py-2 text-[12.5px]",
                error ? "bg-red-50 text-red-800" : "bg-brand-50 text-ink-700",
              )}
            >
              {error ?? message}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    );
  },
);
