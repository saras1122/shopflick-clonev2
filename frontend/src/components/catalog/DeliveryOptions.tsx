import { RefreshCcw, Truck } from "lucide-react";
import { delivery } from "@/content/marketing";

const ICONS = [Truck, RefreshCcw] as const;

/** Static store policy text (F2-AC15, OPEN_QUESTIONS Q11). */
export function DeliveryOptions() {
  return (
    <section aria-labelledby="delivery-options" className="space-y-2">
      <h2 id="delivery-options" className="font-display font-bold">
        {delivery.heading}
      </h2>
      <p className="font-display font-extrabold text-success">{delivery.express}</p>
      <ul className="flex flex-wrap justify-between gap-2 rounded bg-gray-100 p-2 text-sm">
        {delivery.perks.map((perk, i) => {
          const Icon = i % 2 === 0 ? ICONS[0] : ICONS[1];
          return (
            <li key={perk} className="flex items-center gap-1">
              <Icon aria-hidden="true" size={20} />
              {perk}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
