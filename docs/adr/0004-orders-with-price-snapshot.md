# ADR-0004: Order header + items with price snapshots; status per order

- **Status:** Proposed (depends on Q2)
- **Date:** 2026-12-09
- **Related:** PRD F5, F6, F9, F10; parity P-80, P-84, P-85, P-94; Principles 2.4

## Context
v1 has no order entity. Each cart line becomes a `book` document with its own status and a copy of the shipping details. The UI groups lines into "orders" by matching `createdAt` to the minute. Prices are not stored, so history and revenue use the product's *current* price. The order number is hard-coded ("841").

## Options
1. **`orders` (header: number, shipping, totals, status) + `order_items` (snapshot) + `order_status_history`.** Status per order.
2. Same tables, but **status per item**: closer to v1, allows partial shipments, with more complex screens and transition rules.
3. Keep v1's per-line model in a relational table. Keeps the defects.

## Decision
Option 1 (the default for Q2). Items snapshot product id, name, category slug, first image, unit price, quantity and line total. The header stores subtotal, fee (and label), total, item count and estimated delivery. Order numbers are `SF-<year>-<6-digit sequence>`. Status transitions follow `OrderStatusPolicy` (ARCHITECTURE §3.4). Every change is written to `order_status_history`.

## Consequences
- History, the admin list and analytics read stored values, so price changes never rewrite the past (TC-ORD-20, TC-ANL-12).
- The UI still looks like v1 (cards with the first two items), but each card is a real order.
- If Q2 picks per-item status, this ADR is superseded. Only V6, `OrderStatusPolicy` and the admin order screen change.
