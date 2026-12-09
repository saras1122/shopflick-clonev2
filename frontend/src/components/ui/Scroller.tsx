"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/**
 * A horizontal, snap-scrolling list with previous/next buttons (CategoryStrip, ProductScroller). The
 * list is positioned so absolutely positioned descendants (sr-only text) stay inside its clipping and
 * never widen the page.
 */
export function Scroller({ label, children }: { label: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);

  function scroll(direction: -1 | 1) {
    const element = list.current;
    if (!element) return;
    element.scrollBy({ left: direction * Math.max(element.clientWidth * 0.8, 200), behavior: "smooth" });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label={`Scroll ${label} left`}
        className="absolute left-0 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white p-2 shadow-md hover:bg-gray-100 md:block"
      >
        <ChevronLeft aria-hidden="true" size={20} />
      </button>
      <ul ref={list} aria-label={label} className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-3 [scrollbar-width:thin]">
        {children}
      </ul>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label={`Scroll ${label} right`}
        className="absolute right-0 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white p-2 shadow-md hover:bg-gray-100 md:block"
      >
        <ChevronRight aria-hidden="true" size={20} />
      </button>
    </div>
  );
}
