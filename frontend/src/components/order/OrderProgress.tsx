import { Check } from "lucide-react";
import type { OrderStatus } from "@/lib/types";
import { PROGRESS, STATUS_LABEL } from "./order-labels";

/** Pending → Shipped → In transit → Delivered (F6-AC4). A cancelled order shows a badge instead. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED") {
    return <p className="w-fit rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-danger">Cancelled</p>;
  }
  const current = PROGRESS.indexOf(status);
  return (
    <ol aria-label="Order progress" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {PROGRESS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} aria-current={i === current ? "step" : undefined} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className={`h-0.5 w-4 rounded-full transition-colors duration-500 sm:w-8 ${done ? "bg-success" : "bg-slate-300"}`} />}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                done ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-600"
              }`}
            >
              {done && <Check aria-hidden="true" size={14} />}
              {STATUS_LABEL[step]}
              {!done && " "}
              {!done && <span className="sr-only">(not yet)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
