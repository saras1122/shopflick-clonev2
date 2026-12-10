<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-53

**Work Order:** WO-53 — Retrospective .sw-factory records for the 20 resolved Work Orders
**Created At (UTC):** 2026-12-10

## Summary

Write a `.sw-factory/WO-<n>/` folder for each of the 20 Work Orders resolved before the Software Factory execution method was adopted: #1–#10, #15, #31, #33, #35, #37, #39, #41, #43, #45, #47. Every file is built by a script from GitHub data (issues, issue comments, PRs, their files, comments and checks). Each is labelled as a retrospective record, and nothing is asserted beyond that evidence. The docs that WO-49 wrote ("no backfilled folders") are updated to allow exactly this kind of labelled retrospective record.

## Code Reuse And Package Structure

Reused:
- The skill's `update-context-index.sh` fills each `context.md` in the standard format.
- The checklist and review-log templates provide the item wording and section names, so retrospective files line up with live ones.
- GitHub data snapshots in the session scratchpad: `issues.json`, `prs.json`, `c<n>.json` (issue comments), taken with `gh ... --json` on 2026-12-10.

Created:
- `.sw-factory/WO-{1..10,15,31,33,35,37,39,41,43,45,47}/`, each with `context.md`, `implementation-plan.md`, `checklist.md` and `review-log.md`.
- `.sw-factory/WO-53/`: this Work Order's own live records.

The generator script stays in the scratchpad and is not committed. It is a one-off, and the committed records state how they were made.

Modified:
- `.sw-factory/README.md`: replace the "no folders for #1–#48" paragraph with the retrospective-record rule and the list of retrospective Work Orders.
- `AGENTS.md`: "Never create `.sw-factory` records for work that was not executed that way" becomes "only clearly labelled retrospective records built from real history; never invent a review round or tick a step without evidence".
- `docs/SOFTWARE_FACTORY.md`: the sentence "Work before WO-49 … has no `.sw-factory` folder" updated to match.
- `docs/TASK_TRACKER.md`: change-log line.

## Components And Flow

For each Work Order *n*:
1. **Delivering PR(s):** use `closedByPullRequestsReferences`. For #10 there is no link, so use PR #22, whose body references #10. #1 and #2 share PR #12.
2. **Evidence** (the rules actually used; Round 1 and Round 2 of the review corrected the first version):
   - **Acceptance criteria:** the issue has an "Acceptance" heading. PRD references are the `F<n>-AC<m>` IDs, plus features named as "PRD F<n>" without a criterion ID.
   - **Plan:** a heading containing "Plan", an inline "Plan:" / "Plan," in the body, or plan comments (starting with `## Plan`, `## Sharpened plan`, `Plan update`, `**Plan update`, `Plan note` or `Owner decision`).
   - **Approval:** comments containing "Plan approved", "approval delegated", "approval is delegated", "standing dele" or "Plan above is final".
   - **Testing in the plan:** a tests heading or table column, a `**Tests:**` line (quoted up to the next blank line, link text only, at most 220 characters with "…" when cut), `TC-` IDs, or (for inline plans) the first sentence that mentions tests. That sentence is quoted as the evidence.
   - **Tests in the PR:** only real test files: `backend/src/test/`, `frontend/e2e/`, `frontend/src/test/`, and `*.test.*` / `*.spec.*` files. The full file list comes from the paginated API, because the PR list caps it at 100. WO-1 claims none, because PR #12's tests belong to WO-2.
   - **Docs touched and docs named:** PR files under `docs/`. Docs named in the issue are `docs/…/*.md` paths, bare `NAME.md` and upper-case names like `DEVELOPER_GUIDE`, kept only if the file exists.
   - **CI:** the PR's `statusCheckRollup` names and conclusions.
   - **Review:** GitHub reviews (none exist), and the author's own station-6 self-review comment in any of its forms ("Step 6", "Step-6", "## Review (station 6)", "## Review (step 6)").
   - **Merge:** `mergedAt` and the merge commit.
3. **Files written:**
   - `context.md`: through `update-context-index.sh`. Requirements = the PRD IDs found; blueprints = the docs named in the issue (the "Docs named" rule below); status `done`; branch and PR URL.
   - `implementation-plan.md`: a retrospective banner, then the issue body and its plan comments **word for word**. Headings are demoted two levels (three inside comments), and a note says links are kept as written.
   - `checklist.md`: the template's items in order. Each is `[x]` with its evidence, or `[SKIP]` with a reason (for example "Not recorded at the time", "No test files changed in PR #M", "No independent review was done"). Phase certifications are `[SKIP]` ("phase not executed under this method").
   - `review-log.md`: a banner and a "Retrospective note" (CI checks, GitHub reviews: none, the author's Step 6 comment link if any, merge commit and date), then **Verdict: NOT REVIEWED (retrospective record)**. No review round is created.

## Steps

1. Write the generator in the scratchpad. Run it into the worktree `E:\shopflick-retro` (branch `docs/53-retro-records`, stacked on `docs/49-software-factory-method`).
2. Spot-check three Work Orders by hand against GitHub: #6 (checkout), #15 (security) and #47 (latest).
3. Update `.sw-factory/README.md`, AGENTS.md, SOFTWARE_FACTORY.md and TASK_TRACKER.
4. Tick this Work Order's own checklist, and fill its `context.md`.
5. An independent review subagent checks a sample of records against GitHub and the honesty rules, then writes `review-log.md` for WO-53.
6. Open the PR (`Closes #53`), based on `docs/49-software-factory-method`, so its diff shows only this Work Order. Merge after PR #50.

## Testing

Docs-only, so there are no runtime tests. Checks:
- **Completeness:** 20 folders × 4 files. Every checklist item is `[x]` or `[SKIP]` with a reason, with no unchecked `- [ ]` anywhere in the retrospective checklists.
- **Honesty:** no retrospective `review-log.md` contains `APPROVED`. Every retrospective file contains the banner. "Independent review" is `[SKIP]` in all 20.
- **Fidelity:** for three Work Orders I spot-checked (the reviewers checked all 20), the plan text equals the issue body and plan comments (diff after normalising the heading demotion), and the PR, merge commit and check names match `gh pr view`.
- **Links:** the relative-link check passes on the edited docs and on the generated `context.md` files.
- **CI:** stays green. The parity sweep is unaffected.
