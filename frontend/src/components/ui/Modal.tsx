"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { EASE_APPLE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}

/** A sheet that scales up from the centre over a blurred backdrop. */
export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = "max-w-2xl",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0 bg-black/30 backdrop-blur-md"
            onClick={onClose}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_APPLE }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8, transition: { duration: 0.18 } }}
            transition={SPRING}
            className={cn(
              "relative flex max-h-[86vh] w-full flex-col overflow-hidden rounded-panel bg-white/95 shadow-pop backdrop-blur-xl",
              width,
            )}
          >
            <header className="flex items-start justify-between gap-4 px-7 pb-4 pt-6">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
                {subtitle ? <p className="mt-1 text-[14px] text-ink-500">{subtitle}</p> : null}
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close"
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.06] text-ink-500 transition-colors hover:bg-black/[0.1] hover:text-ink"
              >
                <X size={14} strokeWidth={2.5} />
              </motion.button>
            </header>
            <div className="subtle-scroll flex-1 overflow-y-auto px-7 pb-5">{children}</div>
            {footer ? (
              <footer className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-canvas/70 px-7 py-4">
                {footer}
              </footer>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
