<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-33

**Work Order:** WO-33 — fix: code review findings (cart, sessions, admin, uploads)

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #33 and PR #34. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #33 as written

Plan, from the code review on 2026-12-10. One test per fix.

1. `CartView`: a rejected session cookie (`/auth/me` 401) must not leave `/cart` loading forever: show a log-in prompt with `next=/cart`.
2. `CartLine`: + stops at `min(availableStock, 99)` (server `@Max(99)`); one shared constant.
3. `ProductForm`: Save is disabled and submit blocked while `ImagePicker` uploads are in flight.
4. `OrderAdminService`: empty `status` values are ignored (no 500).
5. `SessionUserConverter`: `password_changed_at` is stored rounded up to the next whole second, and tokens with `iat` before it are rejected, so a session from the same second as a reset ends too (a sign-in in that same second must sign in again).
6. `ShippingForm`: stock/availability errors also refresh the cart and stock views.
7. `api.ts`: retry an unsafe request only when the 403 is a CSRF failure, not every 403.
8. `ImageService`: an uploaded file is removed if the transaction rolls back after it was written.
