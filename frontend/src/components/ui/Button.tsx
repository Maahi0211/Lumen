"use client";

import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  children?: React.ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-[0_1px_2px_rgba(0,0,0,0.12)]",
  outline:
    "bg-white text-ink border border-black/[0.08] hover:bg-black/[0.03] shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
  ghost: "bg-transparent text-ink-500 hover:bg-black/[0.05] hover:text-ink",
  danger: "bg-white text-danger border border-black/[0.08] hover:bg-red-50",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px] gap-1.5 rounded-full",
  md: "h-10 px-5 text-[14px] gap-2 rounded-full",
  lg: "h-12 px-7 text-[16px] gap-2 rounded-full",
};

/** Pill button with a springy press, the way controls feel on Apple platforms. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, disabled, type = "button", ...props },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.01em] transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25",
        "disabled:cursor-not-allowed disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});
