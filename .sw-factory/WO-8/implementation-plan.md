<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-8

**Work Order:** WO-8 — feat: phase 7 - admin: orders and analytics

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #8 and PR #20. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #8 as written

**PRD reference:** F9, F10 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-93…P-95 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 7](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-7-admin-orders-and-analytics-issue-8-f9-f10)  
**Blocked by:** #6, #7

#### Goal
Admins manage the order lifecycle and see real analytics for every range.

#### Acceptance criteria
- [ ] **F9-AC1** `edit-productStatus` lists every order, newest first, 20 per page: order number, date, customer name and email, city, pincode, item count, total, status
- [ ] **F9-AC2** The list can be filtered by status and searched by order number or customer email
- [ ] **F9-AC3** Opening an order shows its items, shipping details and status history
- [ ] **F9-AC4** Changing the status (select + Save) → `200`, and the list and detail refresh
- [ ] **F9-AC5** Status moves only forward through PENDING → SHIPPED → IN_TRANSIT → DELIVERED (steps may be skipped). CANCELLED is reachable from PENDING or SHIPPED. DELIVERED and CANCELLED are final. Anything else → `409` `INVALID_STATUS_TRANSITION`
- [ ] **F9-AC6** Every change is recorded (from, to, by whom, when). An admin cancel restores stock in the same transaction
- [ ] **F10-AC1** Four views keep v1's paths and labels: `charts` (Sales Analysis), `delivery-analysis` (CityWise Analysis), `category-analysis` (Category Analysis), `profit` (now **Revenue Analysis**)
- [ ] **F10-AC2** Each view offers Last 7 Days (7 daily buckets), Last Month (30 daily buckets), Last Year (12 monthly buckets) and Last 5 Years (5 yearly buckets). Buckets use Asia/Kolkata dates, and empty buckets show 0
- [ ] **F10-AC3** Sales = number of orders per bucket (with units as a second series). Cancelled orders are excluded
- [ ] **F10-AC4** CityWise = orders per city (trimmed, case-insensitive), top 10 plus "Other"
- [ ] **F10-AC5** Category = units sold per category, from the order item snapshots
- [ ] **F10-AC6** Revenue = the sum of order subtotals per bucket (the fee excluded), from stored amounts
- [ ] **F10-AC7** Each view shows a pie chart, a bar chart and a data table for screen readers. When there is no data, it says "No orders in this period"
- [ ] **F10-AC8** Aggregation runs in SQL on the server. Each endpoint responds within 500 ms (p95) with 10,000 orders

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T7.01 | BE | Admin orders R1–R3 |
| T7.02 | BE | Analytics service N1–N4 |
| T7.03 | BE | Demo order generator (perf data) |
| T7.04 | FE | Orders admin page |
| T7.05 | FE | Analytics views (4 pages) |
| T7.06 | QA | TC-ADM-O, TC-ANL, perf check, E2E admin orders |

**Risks:** time-zone bucket edges (tests at 23:59 / 00:01 IST). Price changes rewriting history (snapshot test). An emptied last page after a status change (step back; test). Two admins changing one order (409 test).

**Exit:** F9-AC1…6 and F10-AC1…8 pass. `v2.0.0-beta.1` tagged (Phases 5–7).

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #8

### Comment by saras1122 on 2026-12-09

##### Plan (sharpened before building)

Branch: `feat/8-admin-orders-analytics`, stacked on #19 (it needs the admin layout) and rebased onto `main` when #19 merges. No migration: V6 already has the indexes the queries need (`status, created_at` and `created_at`). New dependency: **recharts** (named in T7.05) for the pie and bar charts.

###### Backend
| Task | What |
|---|---|
| T7.01 | `order/OrderAdminService` + `admin/AdminOrderController`.<br>**R1:** repeatable `status`; `q` matches part of the order number, the shipping email or the account email (escaped LIKE); newest first; 20 per page, max 50. Customer names and emails are read in one batch through `auth`.<br>**R2:** the detail plus `customer` and `version`.<br>**R3:** `{status, version}`. A stale version is refused with `CONCURRENT_UPDATE`. `OrderStatusPolicy` for ADMIN decides the move, otherwise `INVALID_STATUS_TRANSITION`. History records ADMIN and the admin's id. A cancel returns the stock in the same transaction. |
| T7.02 | `analytics/AnalyticsService`, `AnalyticsRepository` (JdbcTemplate with four `GROUP BY` queries over `created_at AT TIME ZONE 'Asia/Kolkata'`, cancelled orders excluded) and the pure `BucketFiller`.<br>`BucketFiller` zero-fills 7 or 30 days, 12 months or 5 years, ending today in India, and folds anything past the top 10 into "Other".<br>`AnalyticsRange` parses `7d`, `30d`, `12m` and `5y`; anything else is a 400.<br>Units are `orders.item_count`, revenue is `SUM(subtotal)`, cities are grouped by `LOWER(TRIM(city))`, and categories come from `order_items.category_slug` joined to the category labels. The endpoints are N1–N4 in `admin/AdminAnalyticsController`. |
| T7.03 | `DemoOrderGenerator`: dev profile only, runs when `shopflick.demo.orders` is above 0, and batch-inserts orders spread over 5 years. The same generator feeds the performance test. |

###### Frontend
| Task | What |
|---|---|
| T7.04 | `edit-productStatus`: `DataTable` (number, date, customer, city, pincode, items, total, status), a status filter, and search, all in the URL; 20 per page. The detail drawer shows items, shipping and history, plus a status select that offers only the moves allowed (the same rules as the server) and Save. After a save the list and detail refresh. If the last row leaves a filtered page, the view steps back a page. A 409 is shown in the drawer. |
| T7.05 | `AnalyticsView`: range radios, a Recharts pie and bar, a data table (screen readers) and "No orders in this period". Four thin pages at the v1 paths: `charts`, `delivery-analysis`, `category-analysis`, `profit` (now "Revenue Analysis"). The sidebar gains the Orders and Analytics groups. |

###### Tests
- **Backend:** TC-ADM-O-01…14 and TC-ANL-01…16. Bucket edges at 23:59 and 00:01 India time. A snapshot test: changing a product price never changes past revenue. Two admins changing one order (one 200, one 409).
- **Performance:** a test with 10,000 generated orders that checks p95 < 500 ms on each endpoint.
- **Frontend:** Vitest for the orders table and drawer, and for the analytics view.
- **E2E:** `admin-orders.spec.ts` (ship → deliver → the shopper sees the order under Delivered) and axe on the admin pages. TC-ADM-U-08's deep link to `/admin-panel/profit` is covered here.

**Exit:** F9-AC1…6 and F10-AC1…8 pass, CI is green, then `v2.0.0-beta.1` is tagged.
