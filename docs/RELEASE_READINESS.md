# Release readiness: v2.0.0

Phase 9 ([issue #10](https://github.com/saras1122/shopflick-clonev2/issues/10)) checks the rebuild against the PRD before `v2.0.0` is tagged. This page records the result: what CI proves on every commit, what was checked by hand, and the deviations the owner is asked to accept in writing (T9.08).

## 1. Proved in CI on every commit

| Area | Evidence |
|---|---|
| Parity (G1) | `tools/check-parity.mjs`: each Keep, Fix, Complete, Replace and New row of the [parity matrix](FEATURE_PARITY_MATRIX.md) names an implemented test ("Verified by" column). The 4 Drop rows need none |
| Acceptance criteria | Every case in [TEST_CASES](TEST_CASES.md) names its implementation; the automated ones run in the `backend`, `frontend` and `e2e` jobs |
| Security (G2) | Generated authorization matrix (every route × guest, shopper, admin; an unclassified route fails), CSRF on every state-changing route, mass-assignment and stock checks, secrets kept out of responses and logs, page CSP and headers (`SecurityMatrixIntegrationTest`, `NoSecretsIntegrationTest`, `e2e/a11y-sweep.spec.ts`). CodeQL (security-extended) and `npm audit --omit=dev --audit-level=high` (Dependabot was turned off by the owner on 2026-12-10) |
| Accessibility | axe (no serious or critical violations) on every route at 360 px and 1280 px as guest, shopper and admin, and a keyboard-only checkout with visible focus |
| Performance | Analytics p95 < 500 ms with 10,000 orders (`AnalyticsPerformanceTest`) |
| Reliability | The Docker job restarts the stack on its volume and runs the backup/restore drill of [DEVELOPER_GUIDE §8](DEVELOPER_GUIDE.md#8-operations) (sign up, back up, wipe, restore, sign in) |
| Maintainability | JaCoCo and Vitest coverage gates, ArchUnit rules, Conventional Commits |
| Release | A `v*` tag builds and pushes `ghcr.io/saras1122/shopflick-clonev2-backend` and `-frontend` images with that version (`release.yml`) |

## 2. Deviations for the owner to accept

| # | PRD target | What was done instead | Why |
|---|---|---|---|
| D1 | Catalogue and cart p95 < 200 ms, checkout p95 < 500 ms with 1,000 products (TC-PERF-01…03) | `tools/perf/shop.js` (k6) holds these thresholds and fails when they are missed, but it is run by hand, not in CI | Shared CI runners give noisy timings; a laptop run is what the PRD describes |
| D2 | Home page LCP < 2.5 s on fast 4G (TC-PERF-05) | Lighthouse is run by hand on `/` and `/product/[id]` | Same reason as D1 |
| D3 | Manual NVDA pass on the key flows (TC-A11Y-06) | Left to the owner's walk-through below; axe and a keyboard-only checkout run in CI | Needs a person with a screen reader |
| D4 | OWASP dependency-check in CI (IMPLEMENTATION_PLAN T9.03) | CodeQL and `npm audit` (Dependabot, at first part of this, was turned off by the owner on 2026-12-10) | dependency-check needs an NVD API key and adds minutes to every run; `npm audit` covers the frontend; backend dependency advisories now rely on manual updates |
| D5 | Strict page CSP (no `'unsafe-inline'`) | The page CSP allows inline scripts and styles | Next.js needs nonces for strict scripts, and nonces force every page to render dynamically ([Next CSP guide](https://nextjs.org/docs/app/guides/content-security-policy)). Everything else is locked to `'self'`, with `frame-ancestors 'none'` and `object-src 'none'` |
| D6 | F12 v1 data importer (T9.07) | Not built | Q13 was answered "No, fresh start" (accepted 2026-12-09) |

## 3. Manual runs

```bash
# Performance (D1): stack up with demo data, then
k6 run tools/perf/shop.js
# Lighthouse (D2), Chrome DevTools or:
npx lighthouse http://localhost:3000/ --preset=desktop --only-categories=performance
```

## 4. Owner acceptance (T9.08)

**Accepted by the owner on 2026-12-10:** deviations D1–D6 accepted, and the release approved without a separate checklist walk-through ([issue #10](https://github.com/saras1122/shopflick-clonev2/issues/10)). `v2.0.0-rc.1` and `v2.0.0` were tagged from the merge of this phase.

The procedure, for later releases:

Walk through the [release acceptance checklist](TEST_CASES.md#10-release-acceptance-checklist) on `v2.0.0-rc.1`, try sign-in, add to cart, checkout and order history with NVDA (D3), and accept or reject D1–D6. After that, `v2.0.0` is tagged.
