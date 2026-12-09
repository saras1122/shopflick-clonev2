"use client";

import { X } from "lucide-react";
import { useId, useRef } from "react";
import { useModal } from "@/lib/use-modal";
import type { AdminProductDto } from "@/lib/types";
import { ProductForm } from "./ProductForm";

type Props = { product?: AdminProductDto; onClose: () => void };

/** The product form in a modal (F8-AC2, F8-AC3). Mounted only while open. */
export function ProductFormDialog({ product, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModal(panel, true, onClose);
  const title = product ? `Edit ${product.name}` : "Upload product";
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-4 sm:py-10">
      <div className="fixed inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-2xl rounded-[var(--radius-card)] bg-white p-5 text-ink shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-xl font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close form" className="rounded-full p-2 hover:bg-gray-100">
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <ProductForm product={product} onDone={onClose} />
      </div>
    </div>
  );
}
