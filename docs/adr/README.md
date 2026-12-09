# Architecture Decision Records

Each ADR records one significant decision: its context, the options considered, the choice, and its consequences. To propose one, copy [0000-template.md](0000-template.md), take the next number, and open a PR labelled `governance` if it changes a principle.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-monorepo.md) | One repository for backend, frontend and docs | Proposed |
| [0002](0002-auth-cookie-same-origin.md) | JWT in an HttpOnly cookie, same origin through a Next.js rewrite, CSRF token | Proposed |
| [0003](0003-h2-with-flyway.md) | H2 with Flyway migrations and portable SQL | Proposed |
| [0004](0004-orders-with-price-snapshot.md) | Order header + items with price snapshots; status per order | Proposed (depends on Q2) |
| [0005](0005-local-image-storage.md) | Images uploaded to the backend and stored on a volume, replacing Cloudinary | Proposed (depends on Q6) |
| [0006](0006-transactional-checkout.md) | Checkout as one server transaction with atomic stock decrements | Proposed (depends on Q1) |
| [0007](0007-frontend-data-fetching.md) | Client-side data fetching with TanStack Query through `/api` | Proposed |
| [0008](0008-server-side-analytics.md) | Analytics aggregated in SQL on the server | Proposed |

Statuses: **Proposed** → **Accepted** (when the plan is approved) → optionally **Superseded by ADR-NNNN**.
