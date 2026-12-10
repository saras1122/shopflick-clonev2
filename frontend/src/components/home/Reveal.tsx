"use client";

import type { ReactNode } from "react";
import { useInView } from "@/lib/use-in-view";
import { useReducedMotion } from "@/lib/use-media-query";

/** Where a section starts before it slides in; the names follow v1's AOS effects (#39). */
const START = {
  "fade-up": "translate-y-6",
  "fade-left": "translate-x-24",
  "fade-right": "-translate-x-24",
};

/** Fades a section in when it scrolls into view (F3-AC13); no animation under reduced motion. */
export function Reveal({
  children,
  className = "",
  effect = "fade-up",
}: {
  children: ReactNode;
  className?: string;
  effect?: keyof typeof START;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const motion = reduced ? "" : `transition duration-700 ease-out ${inView ? "translate-x-0 translate-y-0 opacity-100" : `${START[effect]} opacity-0`}`;
  return (
    <div ref={ref} data-animated={reduced ? "false" : "true"} className={`${motion} ${className}`}>
      {children}
    </div>
  );
}
