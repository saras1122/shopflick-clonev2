"use client";

import { useState, type MouseEvent } from "react";
import { ProductImage } from "./ProductImage";

/** 150 % zoom that follows the pointer (F2-AC12). Only used where the pointer is fine and can hover. */
export function ImageZoom({ src, alt }: { src: string | null; alt: string }) {
  const [origin, setOrigin] = useState<string | null>(null);

  function onMove(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.width ? ((event.clientX - box.left) / box.width) * 100 : 50;
    const y = box.height ? ((event.clientY - box.top) / box.height) * 100 : 50;
    setOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  return (
    <div
      data-testid="image-zoom"
      data-zoomed={origin ? "true" : "false"}
      onMouseMove={onMove}
      onMouseLeave={() => setOrigin(null)}
      className="relative h-full w-full cursor-zoom-in overflow-hidden"
    >
      <div
        className="relative h-full w-full transition-transform duration-100"
        style={origin ? { transform: "scale(1.5)", transformOrigin: origin } : undefined}
      >
        <ProductImage src={src} alt={alt} sizes="(min-width: 1024px) 40vw, 100vw" priority />
      </div>
    </div>
  );
}
