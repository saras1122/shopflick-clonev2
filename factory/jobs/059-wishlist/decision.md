APPROVE

- Round 1: all four reviews (security, ux, ui, code) are `VERDICT: PASS` with no blocking findings. The round limit was not reached.
- CI on PR #60 head e56f27b is green: backend, frontend, docker, e2e and GitGuardian all succeeded.
- F13-AC1..AC12 each map to named tests in build.md (MockMvc, Mockito, the concurrency integration test, and Vitest/RTL). TC-WSH-1..17 are recorded in TEST_CASES with Impl filled.
- The advisories hide no principle violation. The soft 100-item cap and the "already in cart with stock 0 gives 200" move are both stated in the spec or AC9 and documented in API_SPEC 4a. The raw `rose-600` colour and `animate-pulse` without a reduced-motion variant follow the existing code. The admin W5 404 test gap and the focus-after-remove point are follow-up polish, not defects.
- Security holds: the owner always comes from the session, there is no request body, guests get 401 by default, CSRF is enforced on writes, entities stay inside the service, and the client never sends a price or stock value.
- Scope holds: the diff (against chore/57-factory-loop) adds only the wishlist package, migration V8, the spec's UI pieces, the docs it lists and factory bookkeeping. The spec lists no Conflict, and issue #59 carries the `prd` label for the new PRD F13 (Principles 1.3).
- Suggested follow-up issue: add `/wishlist` to `e2e/a11y-sweep.spec.ts` and test the admin 404 on W5.
