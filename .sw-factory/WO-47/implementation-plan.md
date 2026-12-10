<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-47

**Work Order:** WO-47 — Admin orders: sort by order date, ascending or descending

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #47 and PR #48. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #47 as written

#### Request
In the admin panel's Orders page, let the admin sort orders by order date, oldest first or newest first. Date is the only sort key.

#### Plan
- **API (R1 `GET /api/admin/orders`):** add an optional `sort` parameter: `newest` (the default, so today's behaviour stays the same) or `oldest`. Any other value returns `400`. Ties are broken by id in the same direction, so pages stay stable.
- **Backend:** `AdminOrderController` checks `sort` with `@Pattern`. `OrderAdminService.list` takes an `oldestFirst` flag and picks `Sort` asc or desc on `createdAt, id`.
- **Frontend:**
  - `AdminOrderFilters` gains `sort: "newest" | "oldest"`, and `useAdminOrders` sends `sort=oldest` only when it is chosen.
  - `AdminOrders` gets a "Sort by date" select ("Newest first" / "Oldest first"), kept in the URL as `?sort=oldest`.
  - Changing the sort returns to page 1 and keeps the filter and search.
- **Tests:**
  - Backend: `sort=oldest` gives oldest first, and `sort=newest` matches the default. `sort=bogus` returns 400. A non-admin still gets 403 (the security matrix already covers the path).
  - Frontend: choosing "Oldest first" sends `sort=oldest` and updates the URL.
- **Docs:** API_SPEC R1, a PRD F9 criterion, TEST_CASES, TASK_TRACKER.

#### Out of scope
Sorting by any other column.

## Plan comments on issue #47

### Comment by saras1122 on 2026-12-10

Plan note: F9-AC6 and TC-ADM-O-12 were already taken, so the new criterion is **F9-AC7** and the test case is **TC-ADM-O-15**.
