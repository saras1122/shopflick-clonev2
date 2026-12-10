import { formatDateTime } from "@/lib/format";
import type { StatusChangeDto } from "@/lib/types";
import { STATUS_LABEL } from "./order-labels";

const BY: Record<StatusChangeDto["by"], string> = { SHOPPER: "you", ADMIN: "ShopFlick", SYSTEM: "ShopFlick" };

/** Every status change of an order, oldest first (F6-AC7). */
export function OrderTimeline({ history }: { history: StatusChangeDto[] }) {
  return (
    <ol aria-label="Status history" className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {history.map((change, i) => (
        <li key={`${change.at}-${i}`} className="relative">
          <span aria-hidden="true" className={`absolute -left-[1.65rem] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-brand ring-2 ${i === history.length - 1 ? "ring-amber-300" : "ring-slate-200"}`} />
          <p className="font-semibold">{change.from === null ? "Order placed" : STATUS_LABEL[change.to]}</p>
          <p className="text-sm text-slate-600">
            <time dateTime={change.at}>{formatDateTime(change.at)}</time>
            {change.from !== null && ` · by ${BY[change.by]}`}
          </p>
        </li>
      ))}
    </ol>
  );
}
