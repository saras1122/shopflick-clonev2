<!--lint disable strong-marker-->

# Work Order Entity Index: WO-51

**Initialized At (UTC):** 2026-12-10T11:15:35Z
**Current Status:** in_review

## Work Order

- WO-51: Password-reset session test fails after 10:00 UTC on 2026-12-10 (`github-issue-51`)

## Requirements

- F11-AC6: after a reset, sessions issued before it are rejected (TC-PWD-10) (`docs/PRD.md`)
- Issue #51 bug, cause and plan (`https://github.com/saras1122/shopflick-clonev2/issues/51`)

## Blueprints

- Test strategy: test clock and integration base (`docs/TEST_STRATEGY.md`)
- Security: session revocation by password change (`docs/ARCHITECTURE.md`)

## Referenced Blueprints

Blueprints reached through `@…` mentions and links while reading linked blueprints.

- Test case TC-PWD-10 (`docs/TEST_CASES.md`)

## Delivery

- Branch: fix/51-reset-test-time-bomb
- Pull Request URL: https://github.com/saras1122/shopflick-clonev2/pull/52
