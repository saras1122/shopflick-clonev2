# ADR-0001: One repository for backend, frontend and docs

- **Status:** Accepted (2026-12-09)
- **Date:** 2026-12-09
- **Related:** ARCHITECTURE §2, SOFTWARE_FACTORY

## Context
v1 kept `backend/` and `frontend/` in one repository, with no shared tooling. v2 adds docs, ADRs, CI and Docker Compose that cover both apps. A feature (for example the cart) usually changes the API, the UI and the tests together.

## Options
1. **Monorepo** (`backend/`, `frontend/`, `docs/`, `.github/`, `docker-compose.yml`). One issue maps to one PR, even for a full-stack feature. One CI pipeline.
2. **Two repositories** (API and web). Independent release cycles, but every feature needs two coordinated PRs, and contract drift is easy.

## Decision
Monorepo. CI runs both stacks on every PR. Path filters MAY later skip unchanged stacks, but the required checks must still report.

## Consequences
- One PR can change the API contract and its client together. API_SPEC.md and the OpenAPI contract test keep them in step.
- CI runs longer than it would for a single stack. Dependency caching keeps it acceptable.
