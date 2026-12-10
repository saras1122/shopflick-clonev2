<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-55

**Work Order:** WO-55 — docs: add the build prompt (prompt_build.md)
**Created At (UTC):** 2026-12-10T15:15:35Z

## Summary

Commit `prompt_build.md` at the repository root: the prompt that drives the v2 rebuild with the software factory, as written and reviewed by the owner. Record it in the task tracker. No other change.

## Code Reuse And Package Structure

- New: `prompt_build.md` (repository root), the owner's text unchanged.
- Modified: `docs/TASK_TRACKER.md`: one change-log row for #55, and the #49 and #53 rows updated to "merged" (they still said "in review").
- New: `.sw-factory/WO-55/` (this record).

## Components And Flow

Documentation only; no components. The prompt's closing "Review" section matches the review rules in [SOFTWARE_FACTORY.md](../../docs/SOFTWARE_FACTORY.md#software-factory-execution-method), adopted in #49.

## Steps

1. **Branch and record:** branch `docs/55-build-prompt`; create `.sw-factory/WO-55/` with the skill's script.
2. **Add the file:** commit `prompt_build.md` exactly as the owner left it (the owner reviewed the diff; I do not edit its content).
3. **Tracker:** add one change-log row to `docs/TASK_TRACKER.md` and mark the #49 and #53 rows merged (#50, #54).
4. **Deliver:** PR with `Closes #55`, CI green, independent review `APPROVED`, squash merge.

## Testing

No runtime behaviour changes, so no automated tests are added. Checks: `git diff --name-only main...HEAD` lists only the three paths above; `prompt_build.md` matches the owner's working-tree file byte for byte; CI (backend, frontend, docker, e2e) stays green.
