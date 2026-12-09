import type { OrderStatus } from "@/lib/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  SHIPPED: "Shipped",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** The progress steps of an open order (F6-AC4). */
export const PROGRESS: OrderStatus[] = ["PENDING", "SHIPPED", "IN_TRANSIT", "DELIVERED"];

/** v1 tab paths ↔ API tabs (F6-AC1, F6-AC2). */
export const HISTORY_TABS = [
  { href: "/history/shipped", label: "On Shipping", tab: "open" },
  { href: "/history/delivered", label: "Delivered", tab: "delivered" },
  { href: "/history/cancelled", label: "Cancelled", tab: "cancelled" },
] as const;
