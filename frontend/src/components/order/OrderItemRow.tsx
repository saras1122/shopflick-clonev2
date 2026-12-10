import { ProductImage } from "@/components/catalog/ProductImage";
import { formatINR } from "@/lib/format";
import type { OrderItemDto } from "@/lib/types";

/** One bought line: picture, name, quantity and line total as stored at purchase (F6-AC5). */
export function OrderItemRow({ item }: { item: OrderItemDto }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-tile">
        <ProductImage src={item.imageUrl} alt="" sizes="3.5rem" className="p-1 mix-blend-multiply" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 font-medium text-ink">{item.name}</p>
        <p className="text-sm text-slate-600">
          Qty {item.quantity} × {formatINR(item.unitPrice)}
        </p>
      </div>
      <p className="font-bold">{formatINR(item.lineTotal)}</p>
    </li>
  );
}
