import { formatDateTime } from "@/lib/format";
import type { StatusChangeDto } from "@/lib/types";
import { STATUS_LABEL } from "./order-labels";

const BY: Record<StatusChangeDto["by"], string> = { SHOPPER: "you", ADMIN: "ShopFlick", SYSTEM: "ShopFlick" };

/** Every status change of an order, oldest first (F6-AC7). */
export function OrderTimeline({ history }: { history: StatusChangeDto[] }) {
  return (
    <ol aria-label="Status history" className="relative space-y-3 border-l-2 border-gray-200 pl-4">
      {history.map((change, i) => (
        <li key={`${change.at}-${i}`} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.4rem] top-1.5 h-3 w-3 rounded-full bg-brand" />
          <p className="font-semibold">{change.from === null ? "Order placed" : STATUS_LABEL[change.to]}</p>
          <p className="text-sm text-muted">
            <time dateTime={change.at}>{formatDateTime(change.at)}</time>
            {change.from !== null && ` · by ${BY[change.by]}`}
          </p>
        </li>
      ))}
    </ol>
  );
}
