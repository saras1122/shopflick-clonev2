<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-7

**Work Order:** WO-7 — feat: phase 6 - admin: users and products

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #7 and PR #19. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #7 as written

**PRD reference:** F7, F8 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-88…P-92 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 6](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-6-admin-users-and-products-issue-7-f7-f8)  
**Blocked by:** #3, #4, Q6, Q12

#### Goal
A protected admin panel where admins manage user roles and the catalogue, including image uploads.

#### Acceptance criteria
- [ ] **F7-AC1** Every `/api/admin/**` endpoint returns `401` to guests and `403` to shoppers
- [ ] **F7-AC2** `/admin-panel/*` sends guests to login and shows shoppers a "No access" page. Admins see the sidebar (their name, "ADMIN", links). `/admin-panel` opens `all-users`. Deep links such as `/admin-panel/profit` open directly
- [ ] **F7-AC3** The admin layout works from 360 px (the sidebar becomes a drawer)
- [ ] **F7-AC4** `all-users` shows a table with Sr., Name, Email, Role, Created date (`d MMMM yyyy`) and Action. Action changes the role between GENERAL and ADMIN, after a confirmation
- [ ] **F7-AC5** `PATCH /api/admin/users/{id}/role`: changing your own role → `409` `SELF_ROLE_CHANGE`; demoting the last admin → `409` `LAST_ADMIN`. The new role applies from the user's next request
- [ ] **F7-AC6** The users list is paginated (20 per page) and searchable by name or email
- [ ] **F8-AC1** `all-products` shows a grid with image, name, selling price (`formatINR`), stock, an Archived badge and Edit. It has pagination (24), search and a category filter
- [ ] **F8-AC2** **Upload Product** opens a form: name (1–200), brand (1–100), category (one of 13), images (1–8), MRP ≥ 0, selling price ≥ 0 and ≤ MRP, stock (integer ≥ 0), description (≤ 4000, optional). Success → `201`, the toast, the form closes, and the list refreshes
- [ ] **F8-AC3** **Edit** opens the same form pre-filled. Save → `200`. An unknown product → `404`
- [ ] **F8-AC4** `POST /api/admin/images` (multipart) accepts JPEG, PNG and WebP, recognised by their content, up to 5 MB → `201` `{id, url}`. Other types → `415`; too large → `413`
- [ ] **F8-AC5** `GET /api/images/{id}` serves the image to anyone, with `Cache-Control: public, max-age=31536000, immutable`. An unknown id → `404`
- [ ] **F8-AC6** Choosing several files at once uploads all of them, up to the limit. Files beyond 8, or rejected files, are named in a message. Images can be removed, and the first image is the thumbnail
- [ ] **F8-AC7** Clicking a thumbnail in the form opens a full-size preview (lightbox) that closes with Esc
- [ ] **F8-AC8** After a create or edit, the storefront shows the change on its next fetch. Product queries are invalidated
- [ ] **F8-AC9** **Archive / Unarchive** toggles whether the shop shows the product (see F2-AC18, F4-AC13/14, F5-AC15). Past orders still show it
- [ ] **F8-AC10** Validation errors appear next to their fields

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T6.01 | BE | Admin users U1–U2 |
| T6.02 | BE | Image upload I1 |
| T6.03 | BE | Admin products P1–P6 |
| T6.04 | FE | Admin layout and guard |
| T6.05 | FE | All users page |
| T6.06 | FE | All products page, product form, image picker |
| T6.07 | BE | Orphan image cleanup job |
| T6.08 | QA | TC-ADM-U, TC-ADM-P, TC-IMG, E2E admin products |

**Risks:** choosing several files at once kept only the last one in an earlier rebuild (functional state update; test). Over 8 images silently dropped (message names the skipped files; test). A shopper calling admin APIs (403 test on every endpoint, generated from the route list). A fake image with a `.jpg` name (sniffing test). Two admins editing one product (optimistic lock test).

**Exit:** F7-AC1…6 and F8-AC1…10 pass.

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #7

### Comment by saras1122 on 2026-12-09

##### Plan (sharpened before building)

Branch: `feat/7-admin-users-products`. No new migration is needed: V1 (`users.role`), V3 (`images.uploaded_by`) and V4 (`products.version`, `archived`, `product_images`) already hold everything. No new dependencies.

###### Backend
| Task | What | Where |
|---|---|---|
| T6.01 | `GET /api/admin/users` (`q` on name/email, case-insensitive with escaped LIKE; page; size 20, max 50; newest first) and `PATCH /api/admin/users/{id}/role` `{role}`. Rules sit in the pure `RoleChangePolicy`: changing your own role → `SELF_ROLE_CHANGE`; demoting the last admin → `LAST_ADMIN`. The admin count is read inside a transaction that holds a `FOR UPDATE` lock on the admin rows, so two admins demoting each other cannot leave zero admins. `SessionUserConverter` already reloads the user on every request, so the new role applies on the next request. | `auth/UserAdminService` (the `auth` package owns users), `admin/AdminUserController`, `admin/RoleChangeRequest` |
| T6.02 | `POST /api/admin/images` (multipart `file`) calls the existing `ImageService.store` (magic-byte sniffing, generated key). `spring.servlet.multipart`: max file 5 MB, max request 6 MB, so files just over 5 MB reach our own check. Anything larger → `MaxUploadSizeExceededException` → 413 `FILE_TOO_LARGE` (the handler already exists). No `file` part → 400. | `admin/AdminImageController` |
| T6.03 | P1–P6. `ProductRequest` record (whitelisted: name, brand, categorySlug, imageIds 1–8, unique, mrp, sellingPrice ≤ mrp (class-level constraint), stock, description, version). Unknown category → 400 on the `categorySlug` field; unknown image id → 404. Update compares `version` and throws `CONCURRENT_UPDATE` on a mismatch; `ObjectOptimisticLockingFailureException` is also mapped to `CONCURRENT_UPDATE`. Archive and unarchive are idempotent. `AdminProductDto` = detail + `archived`, `version`, `updatedAt`. | `catalog/ProductAdminService` (+ `Product.update/unarchive`), `admin/AdminProductController` |
| T6.07 | `OrphanImageCleanup`, `@Scheduled(cron = "${shopflick.images.cleanup-cron:0 30 3 * * *}")`: deletes images older than 24 h (by the injected `Clock`) that no product or order item uses (row first, then the file; a file that fails to delete is logged). Scheduling is turned off in the test profile; tests call `run()` directly. | `media/` |

The admin package only calls feature services (the ArchUnit rule stays). A new ArchUnit/MockMvc test generates guest → 401 and shopper → 403 checks for **every** `/api/admin/**` mapping from `RequestMappingHandlerMapping`, so new admin endpoints are covered automatically (F7-AC1).

###### Frontend
| Task | What |
|---|---|
| T6.04 | `app/admin-panel/layout.tsx` (client `AdminShell`): loading state → guest sent to login (proxy) / shopper sees "No access" / admin sees a sidebar (avatar initial, name, ADMIN, links) and the content. Below `lg` the sidebar becomes the existing `Drawer`. `/admin-panel` → `redirect("/admin-panel/all-users")`. **The sidebar lists only the pages that exist in this phase (Users, Products).** Phase 7 adds Orders and the four analytics links with their pages, so no link leads to a 404; the deep-link check for `/admin-panel/profit` in TC-ADM-U-08 moves to Phase 7, and Phase 6 checks it with `/admin-panel/all-products`. |
| T6.05 | `all-users`: `DataTable` (Sr., Name, Email, Role, Created `d MMMM yyyy`, Action), debounced search in the URL, pagination, `ConfirmDialog` for the role change, `useChangeRole` updates the row. 409 messages are shown in a toast. |
| T6.06 | `all-products`: grid (image, name, `formatINR` price, stock, Archived badge, Edit), filters (q, category, archived) in the URL, pagination (24). `ProductForm` in a dialog (RHF + Zod that mirrors the server; server field errors mapped back). `ImagePicker`: multi-select with a **functional** state update so every chosen file is kept; uploads run in parallel; the 8-image cap names the skipped files; per-file type/size errors; remove; first = thumbnail; thumbnail → `Lightbox`. Archive/Unarchive. Every save invalidates `queryKeys.products*` and `adminProducts`. |

###### Tests (Impl column updated in the PR)
- **Backend:** TC-ADM-U-01…07, TC-ADM-P-01…13 (TC-ADM-P-09: two threads, one 200 and one 409), TC-IMG-01…10 (01/02/03/05 are new, most of 07/08/10 already exist from Phase 3, and 09 is the cleanup).
- **Frontend:** TC-ADM-U-08/09 and TC-ADM-P-14…17 (Vitest + MSW).
- **E2E:** `admin-users.spec.ts` (TC-ADM-U-10) and `admin-products.spec.ts` (TC-ADM-P-18, axe on both admin pages). The admin login uses the bootstrap admin from the CI `.env`.

###### Risks → how they are handled
- Several files chosen at once keep only the last one → functional state update, and a test chooses 3 files.
- More than 8 images silently dropped → the message names the skipped files; test.
- A shopper calls an admin API → the 401/403 checks are generated from the route list.
- A fake `.jpg` → content sniffing; test.
- Two admins edit one product → version check plus a concurrency test.
- Two admins demote each other → admin rows locked; test.

**Exit:** F7-AC1…6 and F8-AC1…10 pass; `./mvnw verify`, `npm run check` and CI are green.
