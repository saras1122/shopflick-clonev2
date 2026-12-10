import type { LucideIcon } from "lucide-react";

/** A booking-page card heading (#39): a small amber icon badge and the title. */
export function BookingHeading({ id, icon: Icon, children }: { id: string; icon: LucideIcon; children: string }) {
  return (
    <h2 id={id} className="mb-5 flex items-center gap-3 text-lg font-semibold text-ink">
      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <Icon size={18} />
      </span>
      {children}
    </h2>
  );
}

/** The white, lightly bordered card every booking section sits in. */
export const BOOKING_CARD = "rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-lg";

/** Staggered entrance: `rise` with a delay per position, capped so long lists do not lag (#39). */
export const RISE = "animate-rise motion-reduce:animate-none";
export function riseDelay(index: number, stepMs = 70): { animationDelay: string } {
  return { animationDelay: `${Math.min(index, 8) * stepMs}ms` };
}
