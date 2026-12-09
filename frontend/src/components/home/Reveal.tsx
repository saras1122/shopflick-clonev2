"use client";

import type { ReactNode } from "react";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media-query";

/** Fades a section in when it scrolls into view (F3-AC13); no animation under reduced motion. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const motion = reduced ? "" : `transition duration-700 ease-out ${inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`;
  return (
    <div ref={ref} data-animated={reduced ? "false" : "true"} className={`${motion} ${className}`}>
      {children}
    </div>
  );
}
