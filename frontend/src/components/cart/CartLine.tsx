"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { ProductImage } from "@/components/catalog/ProductImage";
import { CARD, RISE, riseDelay } from "@/components/ui/surface";
import { isApiError } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { useRemoveCartItem, useUpdateCartItem } from "@/lib/queries";
import { MAX_LINE_QUANTITY } from "@/lib/schemas";
import type { CartLineDto } from "@/lib/types";

/** Why a line cannot be bought as it is (F4-AC14), or null. */
export function lineWarning(line: CartLineDto): string | null {
  if (line.available) return null;
  if (line.availableStock === 0) return "No longer available";
  return `Only ${line.availableStock} left`;
}

const STEP =
  "flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40";

/** One cart line: image, name, price, stepper, remove and stock warnings (F4-AC5…7, F4-AC14). */
export function CartLine({ line, index = 0 }: { line: CartLineDto; index?: number }) {
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const pending = update.isPending || remove.isPending;
  const { product } = line;
  const warning = lineWarning(line);
  const href = `/product/${product.id}`;

  function setQuantity(quantity: number) {
    update.mutate(
      { itemId: line.id, quantity },
      { onError: (error) => toast.error(isApiError(error) ? error.detail : "Could not change the quantity.") },
    );
  }

  return (
    <li className={`group flex gap-4 ${CARD} p-4 ${RISE}`} style={riseDelay(index)}>
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-tile sm:h-28 sm:w-28">
        <ProductImage src={product.imageUrl} alt="" sizes="7rem" className="p-2 mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 font-semibold">
            <Link href={href}>{product.name}</Link>
          </h2>
          <button
            type="button"
            onClick={() =>
              remove.mutate(line.id, {
                onSuccess: () => toast.success(`Removed ${product.name}`),
                onError: (error) => toast.error(isApiError(error) ? error.detail : "Could not remove the item."),
              })
            }
            disabled={pending}
            aria-label={`Remove ${product.name}`}
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-danger disabled:opacity-40"
          >
            <Trash2 aria-hidden="true" size={20} />
          </button>
        </div>
        <p className="text-sm capitalize text-muted">{product.category.label}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm">
            <span className="sr-only">Price </span>
            {formatINR(line.unitPrice)}
          </p>
          <div role="group" aria-label={`Quantity of ${product.name}`} className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setQuantity(line.quantity - 1)}
              disabled={pending || line.quantity <= 1}
              aria-label="Decrease quantity"
              className={STEP}
            >
              <Minus aria-hidden="true" size={16} />
            </button>
            <output aria-live="polite" className="w-8 text-center font-semibold">
              {line.quantity}
            </output>
            <button
              type="button"
              onClick={() => setQuantity(line.quantity + 1)}
              disabled={pending || line.quantity >= Math.min(line.availableStock, MAX_LINE_QUANTITY)}
              aria-label="Increase quantity"
              className={STEP}
            >
              <Plus aria-hidden="true" size={16} />
            </button>
          </div>
          <p className="text-lg font-bold">
            <span className="sr-only">Line total </span>
            {formatINR(line.lineTotal)}
          </p>
        </div>
        {warning && <p className="text-sm font-semibold text-danger">{warning}</p>}
      </div>
    </li>
  );
}
