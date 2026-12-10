"use client";

import { Expand } from "lucide-react";
import { useState } from "react";
import { FINE_POINTER, useMediaQuery } from "@/lib/use-media-query";
import { ImageZoom } from "./ImageZoom";
import { Lightbox } from "./Lightbox";
import { ProductImage } from "./ProductImage";

type Props = { images: { id: string; url: string }[]; name: string };

/**
 * Thumbnails plus the main image (F2-AC12). Hovering or clicking a thumbnail switches the image.
 * With a mouse the main image zooms; on touch, tapping it opens a lightbox.
 */
export function ProductGallery({ images, name }: Props) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const finePointer = useMediaQuery(FINE_POINTER);
  const current = images[active] ?? null;

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row">
      {images.length > 1 && (
        <ul aria-label="Product images" className="flex gap-3 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-pressed={index === active}
                className={`relative block h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-tile transition-all duration-200 hover:scale-105 motion-reduce:transition-none ${
                  index === active ? "ring-2 ring-brand ring-offset-2" : "opacity-80 hover:opacity-100"
                }`}
              >
                <ProductImage src={image.url} alt="" sizes="4rem" className="p-1 mix-blend-multiply" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
        {finePointer || !current ? (
          <ImageZoom src={current?.url ?? null} alt={name} />
        ) : (
          <button type="button" onClick={() => setLightbox(true)} aria-label={`Open image of ${name}`} className="relative block h-full w-full">
            <ProductImage src={current.url} alt={name} sizes="100vw" priority />
            <Expand aria-hidden="true" className="absolute bottom-3 right-3 text-muted" size={22} />
          </button>
        )}
      </div>
      {lightbox && current && <Lightbox src={current.url} alt={name} onClose={() => setLightbox(false)} />}
    </div>
  );
}
