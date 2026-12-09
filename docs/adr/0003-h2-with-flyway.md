# ADR-0003: H2 with Flyway migrations and portable SQL

- **Status:** Accepted (2026-12-09)
- **Date:** 2026-12-09
- **Related:** DATABASE_DESIGN, Principles 2.5, Q15; parity P-98

## Context
The target stack names H2. v1 used MongoDB with no schema, no migrations and no constraints, which allowed defects such as duplicate cart lines and stock set from the browser.

## Options
1. **H2 file mode + Flyway + `ddl-auto=validate`.** A real schema with constraints, versioned and reviewable, no external database server.
2. **H2 with `ddl-auto=update`.** Fast to start, but the schema drifts, nothing is reviewable, and moving to another database later is risky.
3. **PostgreSQL.** Stronger under concurrency, but not the requested stack.

## Decision
Option 1. Migrations use portable SQL (identity columns, `TIMESTAMP WITH TIME ZONE`, named constraints), so switching to PostgreSQL later is a configuration change plus re-running the migration tests. The data file lives at `./data` (dev) or on the `shopflick-data` volume (`/data/db`, Docker). Tests use in-memory H2 with the same migrations.

## Consequences
- One instance only (file lock). Acceptable for this project (Q15).
- Integrity rules live in the database as well as in the code ([DATABASE_DESIGN §3](../DATABASE_DESIGN.md#3-integrity-rules-and-where-each-is-enforced)).
- Backup = archive the volume while the backend is stopped.
