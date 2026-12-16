import type { Transition, Variants } from "framer-motion";

/** Apple's signature ease: fast start, long, soft settle. */
export const EASE_APPLE = [0.32, 0.72, 0, 1] as const;

export const SPRING: Transition = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 };
export const SPRING_SOFT: Transition = { type: "spring", stiffness: 220, damping: 28, mass: 1 };
export const SPRING_SNAPPY: Transition = { type: "spring", stiffness: 520, damping: 34 };

/** Parent that staggers its children in. */
export const stagger = (delay = 0.06, start = 0.05): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: delay, delayChildren: start } },
});

/** Child that rises into place with a faint blur, like content settling on iOS. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: EASE_APPLE },
  },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, ease: EASE_APPLE } },
};

/** Popover / menu entrance anchored to its trigger. */
export const popover: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: -6 },
  show: { opacity: 1, scale: 1, y: 0, transition: SPRING_SNAPPY },
  exit: { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.14, ease: "easeIn" } },
};
