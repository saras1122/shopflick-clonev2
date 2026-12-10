import { ArrowLeft, Check, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** The white, lightly bordered card the shopper pages sit in; its shadow lifts on hover (#39, #41). */
export const CARD = "rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-lg";

/** Staggered entrance: `rise` (globals.css) with a delay per position, capped so long lists do not lag. */
export const RISE = "animate-rise motion-reduce:animate-none";
export function riseDelay(index: number, stepMs = 70): { animationDelay: string } {
  return { animationDelay: `${Math.min(Math.max(index, 0), 8) * stepMs}ms` };
}

/** A card heading: a small amber icon badge and the title. */
export function CardHeading({ id, icon: Icon, children }: { id: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-5 flex items-center gap-3 text-lg font-semibold text-ink">
      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <Icon size={18} />
      </span>
      {children}
    </h2>
  );
}

/** A page's title in v1's serif, with an optional back link above it and an aside on the right. */
export function PageHeader({ title, back, aside }: { title: string; back?: { href: string; label: string }; aside?: ReactNode }) {
  return (
    <div className="mb-8">
      {back && (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-ink">
          <ArrowLeft aria-hidden="true" size={16} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className={`font-v1 text-4xl text-heading ${RISE}`}>{title}</h1>
        {aside}
      </div>
    </div>
  );
}

const STEPS = ["Cart", "Checkout", "Confirmation"] as const;

/** Cart → Checkout → Confirmation, with the current step marked for assistive technology. */
export function CheckoutSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol aria-label="Checkout progress" className="flex items-center gap-2 text-sm">
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step} aria-current={active ? "step" : undefined} className={`flex items-center gap-2 ${RISE}`} style={riseDelay(i, 120)}>
            {i > 0 && <span aria-hidden="true" className={`h-px w-6 sm:w-10 ${done || active ? "bg-ink" : "bg-slate-300"}`} />}
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                done ? "bg-ink text-white" : active ? "bg-brand text-brand-ink ring-4 ring-amber-200" : "bg-slate-200 text-slate-600"
              }`}
            >
              {done ? <Check size={14} /> : i + 1}
            </span>
            <span className={active ? "font-semibold text-ink" : "text-slate-600"}>
              {step}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** An empty state: an icon in a soft circle, a message (optional when the children carry it), and the next action. */
export function EmptyState({ icon: Icon, title = "", children }: { icon: LucideIcon; title?: string; children?: ReactNode }) {
  return (
    <div className={`flex flex-col items-center gap-3 py-6 text-center ${RISE}`}>
      <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <Icon size={28} />
      </span>
      {title && <p className="text-lg font-semibold text-ink">{title}</p>}
      {children}
    </div>
  );
}

/** The primary action: dark, turning amber with a slight lift on hover and pressing in on click. */
export const PRIMARY_BUTTON =
  "group inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand hover:text-brand-ink hover:shadow-md hover:no-underline active:translate-y-0 active:scale-[0.98] disabled:opacity-60 motion-reduce:transform-none";
