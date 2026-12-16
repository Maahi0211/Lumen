"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils/cn";

interface IconButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  active?: boolean;
  tone?: "default" | "danger";
  children?: React.ReactNode;
}

export function IconButton({
  active = false,
  tone = "default",
  className,
  disabled,
  ...props
}: IconButtonProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.1 }}
      whileTap={disabled ? undefined : { scale: 0.88 }}
      transition={{ type: "spring", stiffness: 520, damping: 28 }}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25",
        "disabled:cursor-not-allowed disabled:opacity-35",
        active
          ? "bg-brand-100 text-brand-700"
          : tone === "danger"
            ? "text-ink-400 hover:bg-red-50 hover:text-danger"
            : "text-ink-400 hover:bg-black/[0.06] hover:text-ink",
        className,
      )}
      {...props}
    />
  );
}
