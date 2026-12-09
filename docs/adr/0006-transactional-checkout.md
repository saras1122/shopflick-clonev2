# ADR-0006: Checkout as one server transaction with atomic stock decrements

- **Status:** Proposed (depends on Q1)
- **Date:** 2026-12-09
- **Related:** PRD F5; parity P-72…P-82; Principles 2.1, 2.3; ARCHITECTURE §3.3

## Context
v1's checkout runs in the browser: for each cart line it reads the stock, posts a booking (which **deletes every user's cart**), and then sets the stock to a value the browser computed, through an unauthenticated endpoint that ignores 0. Two buyers can oversell, the last unit never leaves stock, and partial orders are common.

## Options
1. **`POST /api/orders`: one `@Transactional` service method.** Lock the buyer's user row, atomic conditional decrements in product-id order, all-or-nothing, snapshot, clear only this cart.
2. Same, but partial: order the lines in stock and keep the rest in the cart.
3. Optimistic locking on product rows with retries. More code, and retries can still fail under contention.

## Decision
Option 1 (the default for Q1). `UPDATE products SET stock = stock - :q WHERE id = :id AND stock >= :q AND archived = FALSE`. If 0 rows are updated, the line is short. Any shortage throws, the transaction rolls back, and the response is 409 `INSUFFICIENT_STOCK` listing every short line. The confirmation mail is sent after commit only.

## Consequences
- No overselling, stock can reach 0, and one cart becomes at most one order (TC-ORD-05…17).
- The buyer's row lock serialises only that buyer's checkouts. Different buyers proceed in parallel and are protected by the atomic updates.
- If Q1 picks partial orders, the shortage branch changes to "skip and keep in cart". The decrement mechanism stays the same.
