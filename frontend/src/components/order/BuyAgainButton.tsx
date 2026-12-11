"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { toastPleaseLogIn } from "@/components/cart/use-cart-actions";
import { isApiError } from "@/lib/api";
import { useBuyAgain } from "@/lib/queries";
import type { BuyAgainResultDto } from "@/lib/types";
import { SKIP_REASON_LABEL } from "./order-labels";

/** How many problem lines a toast names before "+N more" (F15-AC8). */
const SHOWN_PROBLEMS = 3;

/** Long enough for a keyboard user to reach the View cart link or read the reasons. */
const RESULT_TOAST_MS = 8000;

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand hover:text-brand-ink disabled:cursor-wait disabled:opacity-60";

/** Each line that was skipped or got less than ordered, as "name: reason". */
function problems(result: BuyAgainResultDto): string[] {
  const reduced = result.added
    .filter((line) => line.quantity < line.requested)
    .map((line) => `${line.name}: Only ${line.quantity} added`);
  const skipped = result.skipped.map((line) => `${line.name}: ${SKIP_REASON_LABEL[line.reason]}`);
  return [...reduced, ...skipped];
}

function ProblemList({ lines }: { lines: string[] }) {
  const more = lines.length - SHOWN_PROBLEMS;
  return (
    <ul className="mt-1 space-y-0.5">
      {lines.slice(0, SHOWN_PROBLEMS).map((line, i) => (
        <li key={i}>{line}</li>
      ))}
      {more > 0 && <li>+{more} more</li>}
    </ul>
  );
}

/** Turns the server's answer into one toast: full success, partial, or nothing added (F15-AC8). */
export function toastBuyAgainResult(result: BuyAgainResultDto) {
  const lines = problems(result);
  if (result.added.length === 0) {
    toast.error("None of these items could be added", {
      description: <ProblemList lines={lines} />,
      duration: RESULT_TOAST_MS,
    });
    return;
  }
  const count = result.added.reduce((sum, line) => sum + line.quantity, 0);
  toast.success(`Added ${count} ${count === 1 ? "item" : "items"} to your cart`, {
    duration: RESULT_TOAST_MS,
    description: (
      <>
        {lines.length > 0 && <ProblemList lines={lines} />}
        <Link href="/cart" className="mt-1 inline-block font-semibold underline">
          View cart
        </Link>
      </>
    ),
  });
}

/**
 * Buy again on an order card and the order page (F15-AC7…AC9). The request has no body: the server
 * decides what goes in the cart, at today's price, and the toast only reports its answer.
 */
export function BuyAgainButton({
  orderId,
  orderNumber,
  className = "",
}: {
  orderId: number;
  orderNumber: string;
  className?: string;
}) {
  const buyAgain = useBuyAgain();

  function onClick() {
    buyAgain.mutate(orderId, {
      onSuccess: toastBuyAgainResult,
      onError: (error) => {
        if (isApiError(error) && error.status === 401) toastPleaseLogIn();
        else toast.error(isApiError(error) ? error.detail : "Something went wrong. Please try again.");
      },
    });
  }

  const pending = buyAgain.isPending;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-busy={pending}
      className={`${BUTTON} ${className}`}
    >
      <RotateCcw aria-hidden="true" size={16} />
      {pending ? "Adding…" : "Buy again"}{" "}
      <span className="sr-only">order {orderNumber}</span>
    </button>
  );
}
