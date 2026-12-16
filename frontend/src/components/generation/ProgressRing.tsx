"use client";

import { useEffect, useId } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

interface ProgressRingProps {
  percent: number;
  size?: number;
  stroke?: number;
}

/** Gradient ring that eases to each new value, with a soft breathing glow. */
export function ProgressRing({ percent, size = 220, stroke = 14 }: ProgressRingProps) {
  const gradientId = useId();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));

  const progress = useMotionValue(clamped);
  const offset = useTransform(progress, (value) => circumference * (1 - value / 100));
  const label = useTransform(progress, (value) => `${Math.round(value)}`);

  useEffect(() => {
    const controls = animate(progress, clamped, { duration: 1.1, ease: [0.32, 0.72, 0, 1] });
    return () => controls.stop();
  }, [clamped, progress]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <motion.div
        aria-hidden
        className="absolute inset-4 rounded-full bg-brand-500/25 blur-2xl"
        animate={{ opacity: [0.35, 0.7, 0.35], scale: [0.95, 1.05, 0.95] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="relative"
        role="img"
        aria-label={`${clamped}% complete`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0A84FF" />
            <stop offset="55%" stopColor="#5E5CE6" />
            <stop offset="100%" stopColor="#BF5AF2" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(0,0,0,0.06)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: offset }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex items-start font-semibold tracking-[-0.04em] text-ink">
          <motion.span className="text-[56px] leading-none">{label}</motion.span>
          <span className="mt-1.5 text-[20px] text-ink-400">%</span>
        </span>
      </div>
    </div>
  );
}
