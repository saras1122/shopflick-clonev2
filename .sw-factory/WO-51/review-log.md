<!--lint disable strong-marker-->

# Review Log: WO-51

**Work Order:** WO-51 — Password-reset session test fails after 10:00 UTC on 2026-12-10
**Initialized At (UTC):** 2026-12-10T11:15:35Z

This file records review and verification rounds. Append new rounds; do not overwrite prior rounds.

---

## Round 1

Reviewer: independent review subagent (did not write the change). Scope: `git diff main...HEAD` (one commit, `3d31114`), PR #52.

### Requirements Alignment

F11-AC6 (`docs/PRD.md:234`) / TC-PWD-10 (`docs/TEST_CASES.md:314`, Impl `I`, `PasswordResetIntegrationTest`) remain fully tested: both TC-PWD-10 methods (`sessionsFromBeforeTheResetStopWorking`, `aSessionFromTheSameSecondAsTheResetEndsToo`) are present; in the changed one only the four `clock.set(...)` instants changed, and the four status assertions (200, 204, 401, 200) and their order are identical. The fix is exactly the issue #51 plan (`base = truncate(now) + 60 s`, then +50 ms, +100 ms, +900 ms, +1 s). No production code changed (`git diff main...HEAD --name-only -- backend/src/main frontend` is empty).

Root cause verified against the code:
- `IntegrationTest.cleanDatabase` sets `clock.set(Instant.now())`; `createUser` saves `passwordChangedAt = clock − 60 s` (sub-second precision).
- `JwtService.issue` sets `iat = clock.instant()`; Nimbus serialises `iat` as a NumericDate in whole seconds, so the decoded `iat` is truncated to the second.
- `SessionUserConverter.convert` rejects when `iat.isBefore(passwordChangedAt.truncatedTo(SECONDS))`.
- `User.changePassword` sets `passwordChangedAt = truncate(now) + 1 s`.
- Old test: session `iat` = 10:00:00Z; once real time reached ≈10:01:01Z, `truncate(now − 60 s)` > 10:00:00, so the first `/me` (old line 173) got 401. The issue's explanation is correct.

New instants keep the test meaningful: `trunc(passwordChangedAt)` = `trunc(now) − 60 s` = `base − 120 s`, so the session at `base + 100 ms` (`iat` = `base`) is accepted (200). The reset at `base + 900 ms` sets `passwordChangedAt` = `base + 1 s`, so the session from the same whole second (`base`) gets 401. The new session at `base + 1 s` (`iat` = `base + 1 s`, not before) gets 200. `base` is a whole second, so +100 ms and +900 ms are guaranteed to share it. The test still fails if `changePassword` drops the `+1 s` or uses the exact instant (that regression gives 200 instead of 401), so it is not vacuous. If `iat` ever kept millis, the outcomes are the same (`base+0.1 s < base+1 s`; `base+1 s` not before `base+1 s`). `MutableClock` does not tick and `src/main` has no `Instant.now()`/`CURRENT_TIMESTAMP`, so there is no wall-clock or precision-dependent path: no intermittency. Moving the clock ~60 s ahead of real time is harmless (expiry checks use the same clock; the reset token is used 850 ms after issue).

**Blocking:** none

**Advisory:** none

### Blueprint Alignment

Test-only change; uses the test-clock approach of `docs/TEST_STRATEGY.md` and leaves the session-revocation rule (ARCHITECTURE, F1-AC11/F11-AC6) untouched.

**Blocking:** none

**Advisory:** none

### Architecture And Conventions

Branch `fix/51-reset-test-time-bomb` and commit `fix(test): ...` follow the conventions; scope is limited to the one test, the tracker line and the WO folder (§6.2). Fully-qualified `java.time` names match the method's existing style (plan said "add the import if missing"; none needed).

**Blocking:**

1. **PR #52 description / Definition of Done** — dimension: Architecture and conventions (PR template not completed). AGENTS.md ("The PR uses `.github/pull_request_template.md` … and completes the checklist honestly"), SOFTWARE_FACTORY §6 and GOVERNING_PRINCIPLES §7 ("acceptance criteria … checked off in the PR") require the template; the PR body has only "What changed", "How it was tested" and "Software Factory records" — no Acceptance criteria (F11-AC6), Parity, Plan checkbox or Definition of Done checklist. **Fix:** edit the PR body to the template: tick F11-AC6 (kept tested), Parity "none", the Plan box, and each DoD item honestly (targeted local test, CI the full gate; no UI/API/doc changes; TASK_TRACKER updated; no new dependencies).

**Advisory:**

1. **`.sw-factory/WO-51/context.md` Delivery** — dimension: Architecture and conventions (records incomplete). `Pull Request URL:` is empty although PR #52 is open. **Fix:** fill in `https://github.com/saras1122/shopflick-clonev2/pull/52` (via `update-context-index.sh` or by hand).
2. **`docs/TASK_TRACKER.md` line / PR text** — dimension: Architecture and conventions (record precision). "failed every run after 10:00 UTC" is slightly imprecise: with `passwordChangedAt = now − 60 s` the test first fails at ≈10:01:01 UTC (the issue body itself says "passes 10:01 UTC"). **Fix (optional):** say "from about 10:01 UTC" or "since the morning of 2026-12-10"; otherwise the line is accurate.

Records check: `checklist.md` Phase 1–2 claims match what is verifiable (one test method + tracker + WO folder, no production code; 16/16 reproduced below; TEST_CASES correctly unchanged as TC-PWD-10's Impl was already `I`). Phase 3/Final unchecked as expected. "Written before the test was edited" cannot be verified from history (single commit), but the plan is also in issue #51, which predates the PR.

### Tests And Build

**Commands run:**

- `git diff main...HEAD --stat` / `git diff main...HEAD` / `git diff main...HEAD --name-only -- backend/src/main frontend`
- `git show docs/49-software-factory-method:.claude/skills/software-factory/execution/review.md`
- `gh issue view 51`; `gh pr view 52`; `gh pr checks 52`
- `cd backend && ./mvnw -q test -Dtest=PasswordResetIntegrationTest -Djacoco.skip=true` → exit 0
- surefire `backend/target/surefire-reports/TEST-com.shopflick.auth.PasswordResetIntegrationTest.xml` → `tests="16" errors="0" skipped="0" failures="0" flakes="0"`; `aSessionFromTheSameSecondAsTheResetEndsToo` passed (run at ≈11:18 UTC, after the original expiry)
- `grep -rn "Instant.parse|LocalDate.of|…" backend/src/test/java`, `grep -rn "clock.set(" backend/src/test/java`, `grep -rn "Instant.now()|CURRENT_TIMESTAMP|…" backend/src/main`

Other time-bomb candidates: none at risk. `AnalyticsIntegrationTest` sets the clock to its fixed `NOW` in `@BeforeEach` **before** creating users/sessions, and `daysAreIndianDays` moves the clock forward and issues a fresh admin session. `OrphanImageCleanupTest` moves the clock only around image storage and restores it. The remaining fixed dates are unit tests with their own `MutableClock` (`AuthUnitTest`, `LoginAttemptServiceTest`, `CartRulesTest`, `OrderRulesTest`, `BucketFillerTest`) and never mix with real time; `src/main` reads time only via the injected `Clock`.

`gh pr checks 52` (as-is at review time): backend **pass**, frontend **pass**, codeql (javascript-typescript) **pass**, GitGuardian **pass**, CodeQL skipping; e2e, docker and codeql (java-kotlin) **pending**. CI is not yet fully green — merge must wait for them (§6.3).

**Blocking:** none

**Advisory:** none

### User-Facing Verification

**Skipped:** yes - test-only change (one integration test method, a tracker line and WO records); no UI, API, email or other observable behaviour changes, so there is nothing to explore by hand.

**Evidence:** `git diff main...HEAD --name-only` touches only `backend/src/test/...`, `docs/TASK_TRACKER.md` and `.sw-factory/WO-51/`.

**Blocking:** none

**Advisory:** none

### Security, Privacy, And Data Safety

**Skipped:** no - checked because the test covers session revocation.

The security rule (`SessionUserConverter`, `User.changePassword`, `JwtConfig`) is unchanged; the test still asserts that a same-second session is revoked by a reset, so coverage of F11-AC6 / #33 is not weakened. No secrets, config, migrations or dependencies changed; the test log shows only a masked email.

**Blocking:** none

**Advisory:** none

### Round 1 Verdict

- Total blocking: 1
- Total advisory: 2
- Files reviewed: `backend/src/test/java/com/shopflick/auth/PasswordResetIntegrationTest.java`, `docs/TASK_TRACKER.md`, `.sw-factory/WO-51/{checklist,context,implementation-plan,review-log}.md`; for verification: `backend/src/test/java/com/shopflick/support/{IntegrationTest,MutableClock}.java`, `backend/src/main/java/com/shopflick/auth/{User,JwtService,SessionUserConverter}.java`, `backend/src/main/java/com/shopflick/config/JwtConfig.java`, `backend/src/test/java/com/shopflick/analytics/AnalyticsIntegrationTest.java`, `backend/src/test/java/com/shopflick/media/OrphanImageCleanupTest.java`, `docs/PRD.md` (F11-AC6), `docs/TEST_CASES.md` (TC-PWD-10), `.github/pull_request_template.md`, PR #52 body, issue #51
- **Verdict:** CHANGES_REQUESTED

---

## Round 2

Reviewer: independent review subagent (did not write the change). Scope: `git diff main...HEAD` at `25e85c4` (commits `3d31114`, `25e85c4`), PR #52 body, issue #51. `25e85c4` touches only `context.md`, `review-log.md` (commits the Round 1 text) and the `docs/TASK_TRACKER.md` line; no Java changed since Round 1.

### Requirements Alignment

Unchanged from Round 1 and re-checked: the test diff in `PasswordResetIntegrationTest.aSessionFromTheSameSecondAsTheResetEndsToo` still replaces only the four `clock.set(...)` instants with `base` (`truncate(clock) + 60 s`) plus 50 ms / 100 ms / 900 ms / 1 s, exactly the issue #51 plan; the four assertions (200, 204, 401, 200) and their order are identical. No production code changed. F11-AC6 / TC-PWD-10 stay fully tested.

**Blocking:** none

**Advisory:** none

### Blueprint Alignment

Test-only change, still on the test-clock approach of `docs/TEST_STRATEGY.md`; session-revocation rule untouched.

**Blocking:** none

**Advisory:** none

### Architecture And Conventions

Round 1 findings:
- **Blocking 1 (PR template): resolved.** PR #52 body now has every template section: `Closes #51`, What changed, Acceptance criteria (F11-AC6 ticked, kept tested), Parity "none", How it was tested (TC-PWD-10, before/after), Plan (ticked), Definition of Done (8 items). Ticks are honest: the build/CI item is reworded to "Targeted local checks pass (the full class). CI is the full gate." instead of claiming `./mvnw verify` or green CI, which matches what was done; UI/API-doc items are marked n/a; TASK_TRACKER updated (true); no new dependencies (true). The "confirmed by the independent reviewer" 16/16 claim matches Round 1's surefire evidence.
- **Advisory 1 (context.md PR URL): resolved.** `Pull Request URL: https://github.com/saras1122/shopflick-clonev2/pull/52`; status set to `in_review`.
- **Advisory 2 (failure time wording): resolved.** TASK_TRACKER line and PR body now say "from about 10:01 UTC". The WO/issue title keeps "after 10:00 UTC", which is the issue's own title and acceptable.

Records check: `checklist.md` Phase 1–2 notes remain truthful; Phase 3 and Final are unchecked, correct while review is in progress (the Final "status updated to `in_review`" box can be ticked now that `context.md` says so, at final completion). `implementation-plan.md` matches the code.

**Blocking:** none

**Advisory:**

1. **PR #52 body, "Software Factory records"** — dimension: Architecture and conventions (record freshness). It says "Round 2 is pending", which becomes stale after this round. **Fix (optional):** update it to the Round 2 verdict when finalising the PR.

### Tests And Build

**Commands run:**

- `git diff main...HEAD --stat`; `git diff main...HEAD -- backend docs`; `git show 25e85c4 --stat` and its diff of `.sw-factory/WO-51/`
- `gh pr view 52 --json body,title,headRefOid` vs `.github/pull_request_template.md`
- `gh issue view 51`; `gh pr checks 52`
- Targeted test not rerun: the Java diff is byte-identical to the one Round 1 ran (16/16, `failures="0"`), and `25e85c4` changes no code.

`gh pr checks 52` (as-is, head `25e85c4`, exit 8 = pending): GitGuardian Security Checks **pass**; backend, frontend, e2e, docker, codeql (java-kotlin), codeql (javascript-typescript) **pending**. CI has rerun for the new head and is not yet green — merge must wait for all checks to pass (§6.3), in particular the backend job, which proves the test passes at a different time of day.

**Blocking:** none

**Advisory:** none

### User-Facing Verification

**Skipped:** yes - test-only change plus records; no UI, API, email or other observable behaviour changes.

**Evidence:** `git diff main...HEAD --stat` touches only `backend/src/test/...`, `docs/TASK_TRACKER.md` and `.sw-factory/WO-51/`.

**Blocking:** none

**Advisory:** none

### Security, Privacy, And Data Safety

**Skipped:** no - re-checked because the test covers session revocation.

No change since Round 1 in code; the same-second revocation assertion (401) is still present. No secrets, config, migrations or dependencies in the diff; PR body contains no tokens or credentials.

**Blocking:** none

**Advisory:** none

### Round 2 Verdict

- Total blocking: 0
- Total advisory: 1
- Files reviewed: `backend/src/test/java/com/shopflick/auth/PasswordResetIntegrationTest.java` (diff), `docs/TASK_TRACKER.md`, `.sw-factory/WO-51/{checklist,context,implementation-plan,review-log}.md`, `.github/pull_request_template.md`, PR #52 body and checks, issue #51
- **Verdict:** APPROVED

---

<!-- Subsequent rounds: copy the structure above and increment the round number. -->
