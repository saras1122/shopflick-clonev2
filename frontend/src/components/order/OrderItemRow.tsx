import { ProductImage } from "@/components/catalog/ProductImage";
import { formatINR } from "@/lib/format";
import type { OrderItemDto } from "@/lib/types";

/** One bought line: picture, name, quantity and line total as stored at purchase (F6-AC5). */
export function OrderItemRow({ item }: { item: OrderItemDto }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="relative h-14 w-14 shrink-0 rounded bg-surface-alt">
        <ProductImage src={item.imageUrl} alt="" sizes="3.5rem" className="p-1" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 font-semibold">{item.name}</p>
        <p className="text-sm text-muted">
          Qty {item.quantity} × {formatINR(item.unitPrice)}
        </p>
      </div>
      <p className="font-bold">{formatINR(item.lineTotal)}</p>
    </li>
  );
}
