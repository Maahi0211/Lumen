"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Logo } from "./Logo";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

const STEPS = [
  { id: "create", label: "Create", match: (p: string) => p === "/" },
  { id: "outline", label: "Outline", match: (p: string) => p.startsWith("/toc") },
  { id: "generate", label: "Generate", match: (p: string) => p.startsWith("/generate") },
  { id: "edit", label: "Edit", match: (p: string) => p.startsWith("/editor") || p.startsWith("/preview") },
];

/** Frosted, sticky nav bar with a sliding step indicator (shown on the setup flow). */
export function AppNav() {
  const pathname = usePathname() ?? "/";
  const activeIndex = STEPS.findIndex((step) => step.match(pathname));

  return (
    <motion.header
      initial={{ y: -56, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ ...SPRING, delay: 0.1 }}
      className="glass sticky top-0 z-40 border-b border-black/[0.06]"
    >
      <div className="mx-auto flex h-[52px] w-full max-w-[1120px] items-center justify-between px-5">
        <Link href="/" aria-label="Lumen home">
          <Logo />
        </Link>

        <nav aria-label="Progress" className="hidden items-center gap-1 sm:flex">
          {STEPS.map((step, index) => {
            const active = index === activeIndex;
            const done = activeIndex > index;
            return (
              <span
                key={step.id}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-300",
                  active ? "text-ink" : done ? "text-ink-700" : "text-ink-400",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="nav-pill"
                    transition={SPRING}
                    className="absolute inset-0 rounded-full bg-black/[0.07]"
                  />
                ) : null}
                <span className="relative">{step.label}</span>
              </span>
            );
          })}
        </nav>

        <span className="hidden w-[84px] sm:block" aria-hidden />
      </div>
    </motion.header>
  );
}
