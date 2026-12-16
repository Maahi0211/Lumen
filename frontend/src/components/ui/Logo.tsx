"use client";

import { motion } from "framer-motion";
import { BRAND } from "@/lib/brand";

/** The Lumen mark: a soft light-orb with a spark. */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      whileHover={{ rotate: 18, scale: 1.08 }}
      transition={{ type: "spring", stiffness: 300, damping: 14 }}
    >
      <defs>
        <linearGradient id="lumen-g" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4FA3FF" />
          <stop offset="0.55" stopColor="#5E5CE6" />
          <stop offset="1" stopColor="#BF5AF2" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#lumen-g)" />
      <path
        d="M16 6.5c.5 4.6 2.9 7 7.5 7.5-4.6.5-7 2.9-7.5 7.5-.5-4.6-2.9-7-7.5-7.5 4.6-.5 7-2.9 7.5-7.5Z"
        fill="#fff"
      />
      <circle cx="23" cy="23.5" r="2" fill="#fff" fillOpacity="0.85" />
    </motion.svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">{BRAND.name}</span>
    </span>
  );
}
