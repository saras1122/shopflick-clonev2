# ADR-0008: Analytics aggregated in SQL on the server

- **Status:** Accepted (2026-12-09)
- **Date:** 2026-12-09
- **Related:** PRD F10; parity P-95

## Context
v1's four charts download every order line (unauthenticated) and aggregate in the browser. Only one range uses real data; the others show hard-coded dummy data. "Profit" double-counts and ignores quantity.

## Options
1. **Server-side `GROUP BY` per view and range, with zero-filled buckets in Java.** Admin-only, fast, and correct by construction.
2. Ship raw orders to an admin-only endpoint and aggregate in the browser. Simpler server code, but it transfers every order and duplicates the business rules in TypeScript.

## Decision
Option 1. Four endpoints (`sales`, `cities`, `categories`, `revenue`), each with `range` = `7d|30d|12m|5y`. Buckets use Asia/Kolkata dates. Cancelled orders are excluded. Values come from stored order amounts and item snapshots. `BucketFiller` (pure Java) adds the empty buckets.

## Consequences
- Charts are correct for every range (TC-ANL-03…12) and fast at 10,000 orders (TC-ANL-15).
- The date-bucket SQL is the one place where H2 and PostgreSQL syntax differ. It sits in one repository class with its own tests.
