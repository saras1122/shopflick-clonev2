"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import banner1 from "@/assets/home/banner-1.webp";
import banner2 from "@/assets/home/banner-2.jpg";
import banner3 from "@/assets/home/banner-3.jpg";
import banner4 from "@/assets/home/banner-4.jpg";
import banner5 from "@/assets/home/banner-5.jpg";
import { useReducedMotion } from "@/lib/use-media-query";

export const BANNER_INTERVAL_MS = 12_000;

const SLIDES: { image: StaticImageData; alt: string }[] = [
  { image: banner1, alt: "ShopFlick offer" },
  { image: banner2, alt: "ShopFlick sale" },
  { image: banner3, alt: "ShopFlick new arrivals" },
  { image: banner4, alt: "ShopFlick deals" },
  { image: banner5, alt: "ShopFlick collection" },
];

/**
 * v1's five home banners (F3-AC8): every 12 s, previous/next and dots, paused while hovered or
 * focused, and still under prefers-reduced-motion.
 */
export function BannerCarousel() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const rotating = !reduced && !hovered && !focused;
  const count = SLIDES.length;

  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), BANNER_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [rotating, count]);

  const go = (next: number) => setIndex((next + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers"
      className="relative mx-auto max-w-7xl overflow-hidden rounded bg-tile md:h-[calc(100vh-4rem)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div aria-live={rotating ? "off" : "polite"} className="h-full">
        {SLIDES.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            hidden={i !== index}
            className="h-full"
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              priority={i === 0}
              sizes="(min-width: 1280px) 1280px, 100vw"
              className="h-auto w-full md:h-full md:object-fill"
            />
          </div>
        ))}
      </div>
      {/* v1 showed no arrows or dots, so they appear only for keyboard focus; they let keyboard users
          stop and step through the slides (WCAG 2.2.2). */}
      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-black shadow pointer-events-none opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
      >
        <ChevronLeft aria-hidden="true" size={22} />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-black shadow pointer-events-none opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
      >
        <ChevronRight aria-hidden="true" size={22} />
      </button>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            className="flex h-6 w-6 items-center justify-center pointer-events-none opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
          >
            <span className={`block h-2.5 w-2.5 rounded-full ${i === index ? "bg-brand" : "bg-white/70"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
