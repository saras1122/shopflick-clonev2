import { RefreshCcw, Truck } from "lucide-react";
import { delivery } from "@/content/marketing";

const ICONS = [Truck, RefreshCcw] as const;

/** Static store policy text (F2-AC15, OPEN_QUESTIONS Q11). */
export function DeliveryOptions() {
  return (
    <section aria-labelledby="delivery-options" className="space-y-3">
      <h2 id="delivery-options" className="text-lg font-semibold text-ink">
        {delivery.heading}
      </h2>
      <p className="font-semibold text-success">{delivery.express}</p>
      <ul className="grid gap-3 text-sm sm:grid-cols-2">
        {delivery.perks.map((perk, i) => {
          const Icon = i % 2 === 0 ? ICONS[0] : ICONS[1];
          return (
            <li key={perk} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-amber-300 hover:bg-amber-50">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <Icon size={18} />
              </span>
              <span className="font-medium text-ink">{perk}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
