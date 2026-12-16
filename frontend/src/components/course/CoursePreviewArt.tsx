"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { BRAND } from "@/lib/brand";

/** Floating stack of "pages" that drifts gently, with a pulsing spark. */
export function CoursePreviewArt() {
  return (
    <div className="relative overflow-hidden rounded-panel bg-gradient-to-b from-[#0b1020] via-[#141a3a] to-[#241a52] p-7 text-white shadow-lift">
      <motion.div
        aria-hidden
        className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#5E5CE6] opacity-50 blur-3xl"
        animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.65, 0.4] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-[#0A84FF] opacity-40 blur-3xl"
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.5, 0.3, 0.5] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative mx-auto mt-2 h-[190px] w-[150px]" role="img" aria-label="Illustration of AI-generated course pages">
        {[2, 1, 0].map((layer) => (
          <motion.div
            key={layer}
            className="absolute inset-0 rounded-[14px] border border-white/20 bg-white/[0.09] p-3 backdrop-blur-md"
            style={{ zIndex: 3 - layer }}
            initial={{ opacity: 0, y: 30, rotate: 0 }}
            animate={{
              opacity: 1,
              y: [0, -6 - layer * 2, 0],
              rotate: (layer - 1) * 7,
              x: (layer - 1) * 16,
            }}
            transition={{
              opacity: { duration: 0.8, delay: 0.3 + layer * 0.12 },
              y: { duration: 5 + layer, repeat: Infinity, ease: "easeInOut", delay: layer * 0.4 },
              rotate: { type: "spring", stiffness: 80, damping: 14, delay: 0.3 + layer * 0.12 },
              x: { type: "spring", stiffness: 80, damping: 14, delay: 0.3 + layer * 0.12 },
            }}
          >
            {layer === 0 ? (
              <div className="space-y-2">
                <div className="h-2 w-12 rounded-full bg-white/70" />
                <div className="h-14 rounded-[8px] bg-gradient-to-br from-[#4FA3FF]/70 to-[#BF5AF2]/70" />
                <div className="h-1.5 w-full rounded-full bg-white/30" />
                <div className="h-1.5 w-4/5 rounded-full bg-white/30" />
                <div className="h-1.5 w-3/5 rounded-full bg-white/30" />
              </div>
            ) : null}
          </motion.div>
        ))}

        <motion.span
          className="absolute -right-6 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5E5CE6] shadow-lg"
          animate={{ scale: [1, 1.15, 1], rotate: [0, 12, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Sparkles size={17} />
        </motion.span>
      </div>

      <p className="relative mt-9 text-[19px] font-semibold leading-tight tracking-[-0.02em]">
        {BRAND.tagline}
      </p>
      <p className="relative mt-2 text-[13px] leading-relaxed text-white/60">
        Research, writing, illustrations and layout, generated from your outline and ready to edit.
      </p>
    </div>
  );
}
