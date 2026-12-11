import type { BuyAgainSkipReason, OrderStatus } from "@/lib/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  SHIPPED: "Shipped",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** Why "Buy again" left a line out (F15-AC8). */
export const SKIP_REASON_LABEL: Record<BuyAgainSkipReason, string> = {
  UNAVAILABLE: "No longer available",
  OUT_OF_STOCK: "Out of stock",
  ALREADY_IN_CART: "Already in your cart",
};

/** The progress steps of an open order (F6-AC4). */
export const PROGRESS: OrderStatus[] = ["PENDING", "SHIPPED", "IN_TRANSIT", "DELIVERED"];

/** v1 tab paths ↔ API tabs (F6-AC1, F6-AC2). */
export const HISTORY_TABS = [
  { href: "/history/shipped", label: "On Shipping", tab: "open" },
  { href: "/history/delivered", label: "Delivered", tab: "delivered" },
  { href: "/history/cancelled", label: "Cancelled", tab: "cancelled" },
] as const;
