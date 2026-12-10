<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-51

**Work Order:** WO-51 — Password-reset session test fails after 10:00 UTC on 2026-12-10
**Created At (UTC):** 2026-12-10

## Summary

TC-PWD-10 (`PasswordResetIntegrationTest.aSessionFromTheSameSecondAsTheResetEndsToo`) hard-codes the instant `2026-12-10T10:00:00Z`. The integration base resets the test clock to the real time, and `createUser` stamps `passwordChangedAt` from it, so once the real time passes that instant the test's session predates the password change and is rightly rejected. The fix builds the test's instants from the test clock, keeping the same sub-second positions and the same assertions. Only the test changes.

## Code Reuse And Package Structure

Reused:
- `support/IntegrationTest`: resets `clock` to `Instant.now()` before each test; `createUser` sets `passwordChangedAt = clock − 60 s`.
- `support/MutableClock.set(Instant)`: the test keeps moving the clock with it.
- The production rule under test (`User.changePassword` truncates to the second and adds 1 s; the JWT filter rejects `iat < passwordChangedAt`) is not touched.

Modified:
- `backend/src/test/java/com/shopflick/auth/PasswordResetIntegrationTest.java`: this one test only.
- `docs/TASK_TRACKER.md`: change-log line.

## Components And Flow

Inside the test:
1. `Instant base = clock.instant().truncatedTo(ChronoUnit.SECONDS).plusSeconds(60);` is a whole second safely after the user's `passwordChangedAt`, which is `now − 60 s`.
2. Request a token at `base + 50 ms`.
3. Issue the "same second" session at `base + 100 ms`; `/me` returns 200.
4. Confirm the reset at `base + 900 ms`, which gives 204. The new `passwordChangedAt` is `base + 1 s`.
5. The old session now gets 401 on `/me`.
6. At `base + 1 s`, a new session gets 200 on `/me`.

These are the same steps and assertions as now, with the hard-coded date replaced by `base`.

## Steps

1. **Edit the test:** introduce `base` and replace the four `Instant.parse(...)` values with `base.plusMillis(50)`, `base.plusMillis(100)`, `base.plusMillis(900)` and `base.plusSeconds(1)`. Add the `ChronoUnit` import if missing.
2. **Run the class:** `./mvnw -q test -Dtest=PasswordResetIntegrationTest -Djacoco.skip=true`.
3. **Tracker:** add the change-log line.
4. **Review:** an independent review subagent writes `review-log.md`.
5. **Deliver:** PR `Closes #51`, CI green, merge.

## Testing

- **Before the fix:** the test fails now (expected 200, got 401 at line 173), reproduced on `main` by the WO-49 reviewer and in CI.
- **After the fix:** the whole `PasswordResetIntegrationTest` passes locally. It must also pass in CI's backend job, which runs at a different time of day, showing the test no longer depends on the wall clock.
- **No weakening:** the diff changes only the instants; the four status assertions (200, 204, 401, 200) and their order stay the same.
