"use client";

import { X } from "lucide-react";
import { useRef } from "react";
import { useModal } from "@/lib/use-modal";
import { ProductImage } from "./ProductImage";

/** A full-screen image viewer for touch devices (F2-AC12). Esc or Close shuts it; focus returns. */
export function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useModal(panel, true, onClose);
  return (
    <div ref={panel} role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-50 flex flex-col bg-black/90">
      <div className="flex justify-end p-3">
        <button type="button" onClick={onClose} aria-label="Close image" className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
          <X aria-hidden="true" size={24} />
        </button>
      </div>
      <div className="relative flex-1">
        <ProductImage src={src} alt={alt} sizes="100vw" />
      </div>
    </div>
  );
}
