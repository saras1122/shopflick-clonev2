# ShopFlick v2: Task Tracker

This tracker holds the live status of every task in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Update it in the same PR that changes a task's status (Definition of Done, [Principles §7](GOVERNING_PRINCIPLES.md#7-definition-of-done)). GitHub issues hold the discussion; this file holds the overview.

**Legend:** ✅ Done · 🔄 In progress · 👀 In review (PR open) · ⏳ Pending · ⛔ Blocked (reason in Notes)

_Last updated: 2026-12-10, by the wishlist job (#59)._

## 1. Dashboard

| Phase | Issue | Tasks | ✅ | 🔄/👀 | ⏳ | ⛔ | Status |
|---|---|---|---|---|---|---|---|
| 0. Analysis and plan | [#1](https://github.com/saras1122/shopflick-clonev2/issues/1) | 8 | 8 | 0 | 0 | 0 | ✅ PR [#11](https://github.com/saras1122/shopflick-clonev2/pull/11) |
| 1. Foundation | [#2](https://github.com/saras1122/shopflick-clonev2/issues/2) | 12 | 12 | 0 | 0 | 0 | ✅ PR [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) |
| 2. Accounts and sessions | [#3](https://github.com/saras1122/shopflick-clonev2/issues/3) | 10 | 10 | 0 | 0 | 0 | ✅ PR [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) |
| 3. Catalogue and storefront | [#4](https://github.com/saras1122/shopflick-clonev2/issues/4) | 11 | 11 | 0 | 0 | 0 | ✅ PR [#14](https://github.com/saras1122/shopflick-clonev2/pull/14) |
| 4. Cart | [#5](https://github.com/saras1122/shopflick-clonev2/issues/5) | 7 | 7 | 0 | 0 | 0 | ✅ PR [#17](https://github.com/saras1122/shopflick-clonev2/pull/17) |
| 5. Checkout and orders | [#6](https://github.com/saras1122/shopflick-clonev2/issues/6) | 10 | 10 | 0 | 0 | 0 | ✅ PR [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) |
| 6. Admin: users and products | [#7](https://github.com/saras1122/shopflick-clonev2/issues/7) | 8 | 8 | 0 | 0 | 0 | ✅ PR [#19](https://github.com/saras1122/shopflick-clonev2/pull/19) |
| 7. Admin: orders and analytics | [#8](https://github.com/saras1122/shopflick-clonev2/issues/8) | 6 | 6 | 0 | 0 | 0 | ✅ PR [#20](https://github.com/saras1122/shopflick-clonev2/pull/20) |
| 8. Password reset | [#9](https://github.com/saras1122/shopflick-clonev2/issues/9) | 5 | 5 | 0 | 0 | 0 | ✅ PR [#21](https://github.com/saras1122/shopflick-clonev2/pull/21) |
| 9. Hardening and release | [#10](https://github.com/saras1122/shopflick-clonev2/issues/10) | 8 | 7 | 0 | 1 | 0 | ✅ PR [#22](https://github.com/saras1122/shopflick-clonev2/pull/22), `v2.0.0`; T9.07 not built (Q13) |
| Post-release: F13 Wishlist | [#59](https://github.com/saras1122/shopflick-clonev2/issues/59) | 5 | 0 | 5 | 0 | 0 | 👀 branch `factory/059-wishlist` |
| **Total** | | **90** | **84** | **5** | **1** | **0** | |

## 2. Tasks

### Phase 0: Analysis and plan (#1)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T0.01 | DOC | Re-verify existing-system docs against v1 source | ✅ | #11 | Additions recorded in existing-system/README |
| T0.02 | DOC | Feature parity matrix | ✅ | #11 | 103 rows |
| T0.03 | DOC | PRD, governing principles, software factory | ✅ | #11 | 139 acceptance criteria |
| T0.04 | DOC | Stack analysis, architecture, API, DB, UI, ADRs | ✅ | #11 | ADR 0001–0008 |
| T0.05 | DOC | Plan, tracker, test strategy and cases, dev guide, open questions | ✅ | #11 | 237 test cases |
| T0.06 | INF | GitHub repo, labels, milestone, templates, branch protection | ✅ | — | Done through the GitHub API |
| T0.07 | INF | Phase issues #2–#10 | ✅ | — | Labelled `status:awaiting-approval` |
| T0.08 | — | Owner approves the plan and answers Q1–Q17 | ✅ | — | Approved 2026-12-09; defaults accepted |

### Phase 1: Foundation (#2)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T1.01 | BE | Spring Boot 4.2 project, profiles, `AppProperties` | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | oauth2 resource-server starter moves to T2.03 (first use) |
| T1.02 | BE | Problem-details error handling, `PageResponse` | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | adds generic codes METHOD_NOT_ALLOWED, NOT_ACCEPTABLE, BAD_REQUEST, CONFLICT |
| T1.03 | BE | Request id filter, logging config | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.04 | BE | Security skeleton, CSRF, headers | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.05 | BE | Actuator, springdoc (dev), `Clock` | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.06 | DB | H2 + Flyway per profile | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | Q15 |
| T1.07 | QA | Integration test base, ArchUnit, JaCoCo gate | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | user/cookie helpers arrive with T2.03 |
| T1.08 | FE | Next.js 16 app, Tailwind tokens, test tooling, rewrites | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.09 | FE | `api.ts`, providers, layout shell, 404, `QueryState` | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.10 | INF | Dockerfiles, Compose, `.env.example` | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | |
| T1.11 | INF | CI workflow + required checks | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | backend, frontend and docker are required checks on main (strict) since 2026-12-09 |
| T1.12 | DOC | Verify DEVELOPER_GUIDE on a clean clone | ✅ | [#12](https://github.com/saras1122/shopflick-clonev2/pull/12) | Docker stack verified by the CI `docker` job (Docker Desktop did not start locally) |

### Phase 2: Accounts and sessions (#3)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T2.01 | DB | `V1__users.sql` | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.02 | BE | User entity, registration service | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | Q4 |
| T2.03 | BE | JWT, session cookies, token resolver, user loader | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | Invalid tokens fall back to anonymous, so a stale cookie never blocks public routes |
| T2.04 | BE | Auth controller (register, login, logout, me) | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.05 | BE | Login lockout | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | Caffeine, 10,000 keys, sliding 15-min window |
| T2.06 | BE | Admin bootstrap | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.07 | FE | Session hooks, header Login/Logout | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.08 | FE | Login and sign-up pages | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.09 | FE | `proxy.ts` route guard | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | |
| T2.10 | QA | TC-AUTH-01…22, E2E auth | ✅ | [#13](https://github.com/saras1122/shopflick-clonev2/pull/13) | E2E runs in the CI docker job |

### Phase 3: Catalogue and storefront (#4)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T3.01 | DB | `V2`–`V4` categories, images, products | ✅ | #14 | |
| T3.02 | BE | Catalogue entities, search service | ✅ | #14 | |
| T3.03 | BE | Catalogue controller C1–C4 | ✅ | #14 | |
| T3.04 | BE | Image storage + `GET /api/images/{id}` | ✅ | #14 | Q6 |
| T3.05 | BE | Demo catalogue seeder + seed picker | ✅ | #14 | Q7 |
| T3.06 | FE | Header, footer, search box, fonts, formatters | ✅ | #14 | Q9 |
| T3.07 | FE | Home page sections | ✅ | #14 | Q8 |
| T3.08 | FE | Product card, product browser, shop/search pages | ✅ | #14 | |
| T3.09 | FE | Product page | ✅ | #14 | Q10, Q11 |
| T3.10 | FE | v1 route compatibility, 404 | ✅ | #14 | |
| T3.11 | QA | TC-CAT, TC-UI, E2E browse, axe, e2e CI job | ✅ | #14 | |

### Phase 4: Cart (#5)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T4.01 | DB | `V5__cart.sql` | ✅ | #17 | |
| T4.02 | BE | Cart service | ✅ | #17 | |
| T4.03 | BE | Cart controller K1–K4 | ✅ | #17 | |
| T4.04 | FE | Add to Cart / Buy wiring | ✅ | #17 | |
| T4.05 | FE | Cart page | ✅ | #17 | |
| T4.06 | FE | Header cart badge | ✅ | #17 | |
| T4.07 | QA | TC-CART-01…20, E2E cart | ✅ | #17 | |

### Phase 5: Checkout and orders (#6)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T5.01 | DB | `V6__orders.sql` | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q2 |
| T5.02 | BE | Pricing, delivery, order-number and status policies | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q5 |
| T5.03 | BE | Transactional `placeOrder` | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q1 |
| T5.04 | BE | Checkout preview | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | |
| T5.05 | BE | Order controller O2–O5, cancel | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q2 |
| T5.06 | BE | Mail gateway + order confirmation | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q3 |
| T5.07 | FE | Checkout page | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | Q8 |
| T5.08 | FE | Order history tabs | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | |
| T5.09 | FE | Order detail, cancel, confirmation | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | |
| T5.10 | QA | TC-ORD-U, TC-ORD incl. concurrency, E2E checkout | ✅ | [#18](https://github.com/saras1122/shopflick-clonev2/pull/18) | |

### Phase 6: Admin: users and products (#7)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T6.01 | BE | Admin users U1–U2 | ✅ | #19 | |
| T6.02 | BE | Image upload I1 | ✅ | #19 | Q6 |
| T6.03 | BE | Admin products P1–P6 | ✅ | #19 | Q12 |
| T6.04 | FE | Admin layout and guard | ✅ | #19 | |
| T6.05 | FE | All users page | ✅ | #19 | |
| T6.06 | FE | All products page, product form, image picker | ✅ | #19 | |
| T6.07 | BE | Orphan image cleanup job | ✅ | #19 | |
| T6.08 | QA | TC-ADM-U, TC-ADM-P, TC-IMG, E2E admin products | ✅ | #19 | |

### Phase 7: Admin: orders and analytics (#8)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T7.01 | BE | Admin orders R1–R3 | ✅ | #20 | |
| T7.02 | BE | Analytics service N1–N4 | ✅ | #20 | |
| T7.03 | BE | Demo order generator (perf data) | ✅ | #20 | |
| T7.04 | FE | Orders admin page | ✅ | #20 | |
| T7.05 | FE | Analytics views (4 pages) | ✅ | #20 | |
| T7.06 | QA | TC-ADM-O, TC-ANL, perf check, E2E admin orders | ✅ | #20 | |

### Phase 8: Password reset (#9)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T8.01 | DB | `V7__password_reset.sql` | ✅ | #21 | |
| T8.02 | BE | Password reset service, A6–A7 | ✅ | #21 | Q3 |
| T8.03 | BE | Token purge job | ✅ | #21 | |
| T8.04 | FE | Forgot / reset password pages | ✅ | #21 | |
| T8.05 | QA | TC-PWD-01…14, E2E reset | ✅ | #21 | |

### Phase 9: Hardening and release (#10)

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T9.01 | QA | Parity sweep (every matrix row → passing test) | ✅ | #22 | |
| T9.02 | QA | Accessibility audit | ✅ | #22 | |
| T9.03 | QA | Security review, authorization matrix, scanning | ✅ | #22 | |
| T9.04 | QA | Performance (k6, Lighthouse) | ✅ | #22 | |
| T9.05 | INF | Backup/restore drill, release image tagging | ✅ | #22 | Q16 |
| T9.06 | DOC | Final docs, CHANGES_FROM_V1 | ✅ | #22 | |
| T9.07 | BE | Optional v1 data importer (F12) | ⏳ | | Not built: Q13 = no (deviation D6) |
| T9.08 | — | Owner acceptance, tag `v2.0.0` | ✅ | #22 | Accepted 2026-12-10 ([RELEASE_READINESS §4](RELEASE_READINESS.md#4-owner-acceptance-t908)) |

### Post-release: F13 Wishlist (#59)

Built by the `/factory` loop, job `059-wishlist` ([spec](../factory/jobs/059-wishlist/spec.md)).

| Task | Tag | Title | Status | PR | Notes |
|---|---|---|---|---|---|
| T13.01 | DB | `V8__wishlist.sql` (`wishlist_items`); optional legacy-ids migration renumbered to V9 in the docs | 👀 | | Q13 = no |
| T13.02 | BE | `com.shopflick.wishlist`: W1–W5, `WISHLIST_FULL`, `CartService.contains` | 👀 | | |
| T13.03 | FE | Heart on every card and the product page, `/wishlist`, header and drawer links, proxy guard | 👀 | | |
| T13.04 | QA | TC-WSH-1…17 | 👀 | | |
| T13.05 | DOC | PRD F13, API_SPEC §4a, ARCHITECTURE §3.6/§4, DATABASE_DESIGN V8, UI_DESIGN route, TEST_CASES §8a | 👀 | | |

## 3. Open questions status

| Q | Topic | Blocks | Answer |
|---|---|---|---|
| Q1 | Checkout all-or-nothing | T5.03 | default accepted: all-or-nothing |
| Q2 | Order status model, cancel | T5.01, T5.05 | default accepted: per order, forward-only, shopper cancels while Pending |
| Q3 | Email | T5.06, T8.02 | default accepted: logged |
| Q4 | Password policy | T2.02 | default accepted: 8–72 |
| Q5 | Flat ₹100 fee and label | T5.02 | default accepted: keep, "Tax" |
| Q6 | Image storage | T3.04, T6.02 | default accepted: local volume |
| Q7 | Demo seed from v1 images | T3.05 | default accepted: curated subset |
| Q8 | Marketing copy | T3.07, T5.07 | default accepted: v1 text |
| Q9 | Fonts | T3.06 | default accepted: Josefin Sans |
| Q10 | Star rating | T3.09 | default accepted: drop |
| Q11 | Delivery options text | T3.09 | default accepted: keep |
| Q12 | Product archive | T6.03 | default accepted: archive/unarchive |
| Q13 | Migrate v1 data | T9.07 | default accepted: no |
| Q14 | Repo visibility | — | default accepted: public |
| Q15 | H2 in production | T1.06 | default accepted: yes |
| Q16 | Hosting | T9.05 | default accepted: Compose only |
| Q17 | Other v1 API consumers | T1.01 | default accepted: none |

## 4. Parity coverage

How many [parity matrix](FEATURE_PARITY_MATRIX.md) rows each phase delivers. The matrix's "Verified by" column links each row to its tests; CI fails if a kept row loses them.

| Phase | Rows | Verified |
|---|---|---|
| 1 | P-97…P-101 (5) | all ✅ |
| 2 | P-06, P-12…P-28 (18) | all ✅ |
| 3 | P-01…P-11 except P-06, P-29…P-56, P-96, P-103 (40) | all ✅ |
| 4 | P-57…P-66 (10) | all ✅ |
| 5 | P-67…P-87 (21) | all ✅ |
| 6 | P-88…P-92 (5) | all ✅ |
| 7 | P-93…P-95 (3) | all ✅ |
| 8 | P-25 (shared with 2) | all ✅ |
| 9 | P-102 (dead code dropped) + all rows verified | ✅ `tools/check-parity.mjs` in CI |
| **Total** | **103** | **99 with tests + 4 Drop** |

## 5. Change log

| Date | Change |
|---|---|
| 2026-12-09 | Tracker created with Phase 0. Phases 1–9 blocked on plan approval |
| 2026-12-09 | Plan approved, open-question defaults accepted; Phase 1 unblocked |
| 2026-12-09 | Phase 1 implemented on `feat/2-foundation`, PR #12 in review |
| 2026-12-09 | PR #12 merged (it also carried the plan docs of #11); Phase 1 done. Phase 2 in PR #13 |
| 2026-12-09 | PR #14 merged; Phase 3 done. `e2e` is now a required check on `main` |
| 2026-12-09 | #15: session-cookie requests skipped CSRF (found by the Phase 4 cart tests); fixed in `fix/15-csrf-session` with TC-F0-06b |
| 2026-12-09 | Phase 4 (cart) in review on `feat/5-cart` |
| 2026-12-09 | PR #17 merged; Phase 4 done; `v2.0.0-alpha.2` released (Phases 3–4) |
| 2026-12-09 | Phase 5 (checkout and orders) in review on `feat/6-orders` |
| 2026-12-09 | PR #18 merged; Phase 5 done (`v2.0.0-beta.1` follows Phase 7) |
| 2026-12-09 | Phase 6 (admin users and products) in review on `feat/7-admin-users-products` |
| 2026-12-09 | PR #19 merged; Phase 6 done |
| 2026-12-09 | Phase 7 (admin orders and analytics) in review on `feat/8-admin-orders-analytics` |
| 2026-12-10 | PR #20 merged; Phase 7 done; `v2.0.0-beta.1` tagged |
| 2026-12-10 | Phase 8 (password reset) in review on `feat/9-password-reset` |
| 2026-12-10 | PR #21 merged; Phase 8 done |
| 2026-12-10 | Phase 9 (hardening and release) in review on `chore/10-hardening-release` |
| 2026-12-10 | Owner accepted deviations D1–D6; PR #22 merged; `v2.0.0-rc.1` and `v2.0.0` tagged |
| 2026-12-10 | PR #38 merged: home page restyled to match the live v1 site (#37) |
| 2026-12-10 | Booking page restyled to match v1 (#39), merged in #40 |
| 2026-12-10 | Orders, cart and shop pages polished with animation (#41), merged in #42 |
| 2026-12-10 | Product page polished with animation (#43), merged in #44 |
| 2026-12-10 | Admin panel polished with animation (#45), merged in #46 |
| 2026-12-10 | Admin orders sortable by order date, oldest or newest first (#47), merged in #48 |
| 2026-12-10 | TC-PWD-10 no longer depends on the wall clock (#51); it failed every run from about 10:01 UTC on 2026-12-10; merged in #52 |
| 2026-12-10 | Software Factory execution method adopted (#49): `software-factory` skill, `.sw-factory/WO-<n>/` records, independent review subagent; merged in #50 |
| 2026-12-10 | Retrospective `.sw-factory` records for the 20 Work Orders resolved before the method (#53), built from GitHub history; verdicts NOT REVIEWED; merged in #54 |
| 2026-12-10 | Automated `/factory` loop (#57): orchestrator skill, 7 agents (spec-writer, builder, security/ux/ui/code reviewers, approver), `factory/board.json` + live dashboard + backlog; the `software-factory` skill is retired and `.sw-factory/` is now an archive |
| 2026-12-10 | Build prompt added as `prompt_build.md` (#55); in review on `docs/55-build-prompt` |
| 2026-12-10 | F13 Wishlist (#59) built by the `/factory` loop on `factory/059-wishlist`; in review |
