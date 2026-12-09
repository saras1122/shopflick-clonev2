# ADR-0002: JWT in an HttpOnly cookie, same origin through a Next.js rewrite, CSRF token

- **Status:** Accepted (2026-12-09)
- **Date:** 2026-12-09
- **Related:** PRD F1, Principles 2.7, 3.3, 3.8; parity P-22, P-24; v1 AUTH §4–5

## Context
v1 put a JWT in a `token` cookie (`Secure; SameSite=None`, no expiry), allowed CORS from one origin, and its middleware let invalid tokens through. Logout cleared the cookie without matching attributes, so it might not clear across sites. v2 still needs stateless sessions (8 h, as in v1) that work in Docker on `http://localhost` and behind HTTPS.

## Options
1. **Cross-origin API + `SameSite=None` cookie + CORS** (like v1). Needs HTTPS everywhere, CORS config, and third-party-cookie behaviour that browsers increasingly block.
2. **Same origin: Next.js rewrites `/api/*` to the backend.** The cookie is first-party, `SameSite=Lax`, and no CORS is needed. Adds a proxy hop.
3. **Bearer token in `localStorage`.** Readable by XSS. Rejected.

## Decision
Option 2.
- Cookie `SHOPFLICK_SESSION`: `HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`, plus `Secure` when `SHOPFLICK_COOKIE_SECURE=true` (default true in `prod`, false in `dev`). Cleared with identical attributes.
- JWT HS256 (Nimbus through Spring Security's OAuth2 resource server), claims `sub`, `iat`, `exp`, secret ≥ 32 bytes from the environment. The token is read from the cookie by a custom `BearerTokenResolver`.
- On each request the user is loaded by `sub`. Requests are rejected if the user no longer exists or `iat` is earlier than `password_changed_at`. Roles come from the database, so a role change applies on the next request.
- CSRF: Spring's `CookieCsrfTokenRepository` (`XSRF-TOKEN` cookie, readable by JavaScript). `lib/api.ts` sends `X-XSRF-TOKEN` on every non-GET request. `SameSite=Lax` already blocks most cross-site POSTs; the token also covers same-site attackers and older browsers.

## Consequences
- No CORS configuration. The backend is not exposed publicly in Docker.
- One database lookup per authenticated request (primary key, cheap) in exchange for immediate role changes and revocation on password reset.
- Tests: TC-AUTH-08…17, TC-SEC-04, TC-F0-06.
