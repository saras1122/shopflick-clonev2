<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-15

**Work Order:** WO-15 — fix(security): unsafe requests with a session cookie skip the CSRF check

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #15 and PR #16. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #15 as written

#### Problem

`SecurityConfig` sets up cookie sessions through Spring Security's `oauth2ResourceServer(...)` DSL. That configurer also registers `csrf.ignoringRequestMatchers(BearerTokenRequestMatcher)`. With our `CookieBearerTokenResolver`, **every request that carries a session cookie skips CSRF protection**. A signed-in shopper's browser can be made to send `POST/PATCH/DELETE` requests from another site, as long as SameSite=Lax lets the cookie through (for example top-level form POSTs from a same-site subdomain).

Found by the Phase 4 cart test: `POST /api/cart` with a real session cookie and no `X-XSRF-TOKEN` returned **201** instead of 403.

TC-F0-06 did not catch it because it authenticates with MockMvc's `user(...)` post-processor, not a real session cookie.

Affects merged code (Phase 2, #13). It breaks F0-AC7 and governing principles §3.1 (CSRF on every unsafe request).

#### Plan

1. `SecurityConfig`: stop using `.oauth2ResourceServer(...)`. Register a `BearerTokenAuthenticationFilter` built from the same `sessions` AuthenticationManager. Give it the `CookieBearerTokenResolver` and the problem+json entry point, and place it before `AnonymousAuthenticationFilter`. Authentication behaviour is unchanged: the cookie is validated on every request, and a bad or expired token counts as signed out. CSRF is no longer silently skipped.
2. Tests in `SecurityIntegrationTest`, all with a **real session cookie** (`shopper()` helper):
   - TC-F0-06b: unsafe request with session cookie and no `X-XSRF-TOKEN` → 403 `FORBIDDEN` "security token".
   - The same request with a valid token → 200.
   - A forged token → 403.
3. Keep every TC-AUTH / TC-F0 test green, especially "expired/tampered cookie counts as signed out" and "public routes work with a stale cookie".
4. Docs: add TC-F0-06b to TEST_CASES with the Impl column, and a TASK_TRACKER note.

Out of scope: anything else in auth.

Done when `./mvnw verify` passes in CI and the new test fails on `main` before the fix.
