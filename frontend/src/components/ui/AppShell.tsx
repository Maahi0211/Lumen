"use client";

import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";
import { AppNav } from "./AppNav";
import { EASE_APPLE } from "@/lib/motion";

/** Full-bleed routes (the editor and preview) bring their own chrome. */
const FULL_BLEED = ["/editor", "/preview"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const fullBleed = FULL_BLEED.some((prefix) => pathname.startsWith(prefix));

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-backdrop min-h-screen">
        {fullBleed ? null : <AppNav />}
        {/* Enter-only transition: the App Router swaps children immediately, so an
            exit animation would play on the *new* page. */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_APPLE }}
        >
          {children}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
