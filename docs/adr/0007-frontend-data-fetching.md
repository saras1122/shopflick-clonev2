# ADR-0007: Client-side data fetching with TanStack Query through `/api`

- **Status:** Accepted (2026-12-09)
- **Date:** 2026-12-09
- **Related:** ARCHITECTURE §4; Principles 2.7, 5.4; STACK_MIGRATION §3

## Context
v1 fetched in every component with raw `fetch` + `useState`, ignored HTTP status codes, had no cache, and kept the user in Redux. v2 uses Next.js 16 (App Router, Cache Components), where server components can fetch too. Stock, cart and orders change often and are user-specific. In an earlier rebuild, a stale product page after an order was a real bug.

## Options
1. **Server components fetch catalogue data from the backend (SSR); client components handle user data.** Better first paint and SEO. Two data paths, cache invalidation across the server/client boundary, and fresh stock is harder to guarantee.
2. **Client components fetch everything through `/api` with TanStack Query; server components only render shells and static content.** One data path, explicit invalidation, simpler tests (MSW).

## Decision
Option 2 for v2.0. Every API call goes through `lib/api.ts`, every hook through `lib/queries.ts` with the `queryKeys` factory. Mutations invalidate exactly the views they make stale (ARCHITECTURE §4 table). Login and logout clear the whole cache.

## Consequences
- Catalogue pages are not server-rendered with data, which matters little for this project. SSR for product pages can be a later PRD item (a new ADR superseding this one).
- Loading states are visible on first load, so skeletons matter (UI_DESIGN §5).
