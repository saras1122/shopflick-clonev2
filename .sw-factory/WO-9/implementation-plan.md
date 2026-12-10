<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-9

**Work Order:** WO-9 — feat: phase 8 - password reset

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #9 and PR #21. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #9 as written

**PRD reference:** F11 ([PRD.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/PRD.md))  
**Parity rows:** P-25 ([FEATURE_PARITY_MATRIX.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/FEATURE_PARITY_MATRIX.md))  
**Plan:** [IMPLEMENTATION_PLAN.md → Phase 8](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/IMPLEMENTATION_PLAN.md#phase-8-password-reset-issue-9-f11)  
**Blocked by:** #3, #6 (MailGateway), Q3

#### Goal
The 'Forgot password?' link works end to end, safely.

#### Acceptance criteria
- [ ] **F11-AC1** `/forgot-password` takes an email. `POST /api/auth/password-reset/request` always returns `202` with the same message, whether or not the email exists
- [ ] **F11-AC2** If the email exists, a token (≥ 256 random bits, URL-safe) is created and stored only as a SHA-256 hash, with a 30-minute expiry. The link `<APP_BASE_URL>/reset-password?token=…` goes through `MailGateway`
- [ ] **F11-AC3** `/reset-password` takes a new password and its confirmation. `POST /api/auth/password-reset/confirm` → `204`. The password is changed and the token is marked used
- [ ] **F11-AC4** An unknown, expired or used token → `400` `INVALID_RESET_TOKEN`, with a link to request a new one
- [ ] **F11-AC5** Requesting a new token invalidates earlier unused tokens for that user
- [ ] **F11-AC6** After a reset, sessions issued before it are rejected (F1-AC11), and the user signs in again
- [ ] **F11-AC7** At most 3 reset emails per email address per hour. Further requests still return `202` but send nothing
- [ ] **F11-AC8** The login page's "Forgot password?" link opens `/forgot-password`

#### Implementation plan (draft from IMPLEMENTATION_PLAN.md; sharpen it here before building)

| Task | Tag | Title |
|---|---|---|
| T8.01 | DB | `V7__password_reset.sql` |
| T8.02 | BE | Password reset service, A6–A7 |
| T8.03 | BE | Token purge job |
| T8.04 | FE | Forgot / reset password pages |
| T8.05 | QA | TC-PWD-01…14, E2E reset |

**Risks:** token in logs (only the `MAIL` logger, per Q3). Timing differences revealing whether an email exists (async mail dispatch; accepted residual risk, documented). Old sessions surviving a reset (`password_changed_at` test).

**Exit:** F11-AC1…8 pass.

**Tests:** see the task list above and [TEST_CASES.md](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/TEST_CASES.md).

**Out of scope:** anything not listed in the acceptance criteria above. New ideas go to a new issue with the `prd` label.

> This issue is `status:awaiting-approval`. Building starts only after the plan in #1 is approved and this label is removed ([SOFTWARE_FACTORY §3](https://github.com/saras1122/shopflick-clonev2/blob/main/docs/SOFTWARE_FACTORY.md#3-plan-write-it-in-the-issue)).

## Plan comments on issue #9

### Comment by saras1122 on 2026-12-09

##### Plan (sharpened before building)

| Task | What |
|---|---|
| T8.01 | `V7__password_reset.sql`: `password_reset_tokens(id, user_id FK ON DELETE CASCADE, token_hash CHAR(64) UNIQUE, expires_at, used_at NULL, created_at)` + index `(user_id, created_at)` |
| T8.02 | `auth/PasswordResetService` + `PasswordResetController` (A6, A7). **Request:** normalise email; unknown → 202, nothing else. Known → lock the user row (serialises a user's requests), count tokens created in the last hour; ≥ 3 → 202, no mail (F11-AC7). Otherwise mark earlier unused tokens used (F11-AC5), create 32 `SecureRandom` bytes → base64url (no padding), store SHA-256 hex, `expires_at = now + 30 min`, publish an event; mail goes out `AFTER_COMMIT` through `MailGateway` with `<APP_BASE_URL>/reset-password?token=…`. The response body is the same constant in every case (F11-AC1). **Confirm:** `{token, password, confirmPassword}` with the same password rules as sign-up (`@PasswordsMatch`, 8–72 chars, ≤ 72 UTF-8 bytes); find by hash, unused and unexpired, else `400 INVALID_RESET_TOKEN`; `User.changePassword` (sets `password_changed_at`, so older sessions get 401, F11-AC6), mark the token used, clear the session cookie in the response. Both endpoints public + CSRF; request DTOs mask secrets in `toString`. |
| T8.03 | `PasswordResetPurge`: daily `@Scheduled` (Asia/Kolkata, 03:45) deletes tokens created more than 7 days ago. |
| Q3 | `LoggingMailGateway` logs to the `MAIL` logger, and the body only when `shopflick.mail.log-body` (`SHOPFLICK_MAIL_LOG_BODY`, default true) is on, as DEVELOPER_GUIDE already documents. No other log line carries a token. |
| T8.04 | `/forgot-password` (email form → the same confirmation for any email), `/reset-password?token=` (new password + confirm; `INVALID_RESET_TOKEN` → invalid-link state with "Request a new link"; success → `/login` with a toast); login "Forgot password?" → `/forgot-password`. |
| T8.05 | Profile `e2e`: `CapturingMailGateway` (`@Primary`, bounded, also logs) and `GET /api/test/mail?to=` with its own filter chain, both `@Profile("e2e")` only; `docker-compose.e2e.yml` adds the profile and CI's e2e job uses it (as TEST_STRATEGY §e2e says). Tests TC-PWD-01…12 (`PasswordResetIntegrationTest`), a check that `/api/test/mail` is 401/404 outside `e2e`, TC-PWD-13 (Vitest), TC-PWD-14 (`e2e/password-reset.spec.ts`). |

**Risks:** token in logs (only `MAIL`, switchable); timing differences between known and unknown emails (mail after commit; residual risk documented in API_SPEC); old sessions surviving a reset (TC-PWD-10); the test-mail endpoint leaking into prod (profile-only bean + a test that it is absent).
