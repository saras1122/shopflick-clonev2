<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-49

**Work Order:** WO-49 — Adopt the Software Factory execution method
**Created At (UTC):** 2026-12-10T11:04:25Z

## Summary

Adopt the Software Factory execution method in this repository: commit the installed `software-factory` skill, run every Work Order through a committed `.sw-factory/WO-<n>/` folder, and move station 6 (review) to an independent review subagent that records its verdict in `review-log.md`. Make the factory visible from the README. The change is documentation and agent configuration only. This Work Order is the first one executed with the method.

Bootstrap note: the skill was installed (deliverable 1) before this plan was written, because the script that creates this folder ships inside the skill. Every other change follows this plan.

## Code Reuse And Package Structure

Reused as they are:
- The skill's own files in `.claude/skills/software-factory/` (SKILL.md, execution guides, templates, scripts). They are not edited, so `skills-lock.json` stays valid and `npx skills update` keeps working.
- The existing process in `docs/SOFTWARE_FACTORY.md`: stations 1–8, the six risk questions, labels and CI gates stay. The method is layered onto stations 3 (plan), 6 (review) and the agent workflow, not a replacement.
- The mermaid context diagram in `docs/ARCHITECTURE.md` §1, as the pattern for the README sketch (simplified, not copied whole).
- The environment variable names in `docs/DEVELOPER_GUIDE.md` (`SHOPFLICK_ADMIN_EMAIL`, `SHOPFLICK_ADMIN_PASSWORD`) for the README admin sign-in note. Names only, no values.

Created:
- `.claude/skills/software-factory/**` and `skills-lock.json` (from the installer)
- `.sw-factory/WO-49/` (`checklist.md`, `context.md`, `implementation-plan.md`, `review-log.md`)
- `.sw-factory/README.md`: what the folder is, one sub-folder per Work Order, WO number = GitHub issue number, and no backfilled folders for work done before WO-49

Modified:
- `docs/SOFTWARE_FACTORY.md`:
  - new section "Software Factory execution method", with the record mapping table and the `.sw-factory` artifacts;
  - station 3 notes that the plan is also kept in `implementation-plan.md`;
  - station 6 is now done by a review subagent, with `APPROVED` / `CHANGES_REQUESTED` and rounds appended;
  - "Working with AI agents" steps rewritten;
  - mermaid flow: station 3 and 6 labels updated (review round 1, A1).
- `AGENTS.md`: the "Read before changing anything" list gains the skill; a new hard rule says every Work Order runs through the skill and `.sw-factory/WO-<n>/`, and the builder never writes its own review verdict.
- `CONTRIBUTING.md`: steps 2 and 5 updated so the summary matches the factory: plan in the issue and `implementation-plan.md`; independent review before merge.
- `README.md`:
  - CI badge;
  - "Software factory" section, a one-screen map linking the skill, `.sw-factory/`, SOFTWARE_FACTORY, GOVERNING_PRINCIPLES, AGENTS, `.github` templates, CI and `tools/check-parity.mjs`;
  - architecture sketch;
  - "Engineering highlights" (race-safe checkout, HttpOnly cookie and CSRF via same-origin proxy, ArchUnit rules, coverage gates, parity sweep, e2e with axe at two widths);
  - admin sign-in note;
  - Status line for the post-release UI work (#36–#48);
  - the OPEN_QUESTIONS row reworded from "need the owner's answer" to "decisions taken, with their defaults and reasons".
- `docs/TASK_TRACKER.md`: change-log line.

Added during review (round 1 and the owner's request), recorded here so the plan matches what landed:
- `docs/SOFTWARE_FACTORY.md`:
  - stations 3 and 6 headings renamed (anchor link in `docs/IMPLEMENTATION_PLAN.md` updated);
  - a "Where the skill says MCP" table (B1);
  - the reviewer can be a person who did not write the change;
  - a note to keep the skill's licence after updates.
- `.claude/skills/software-factory/LICENSE`: the skill's MIT licence, copied from upstream. The licence requires the notice to travel with the copied files.
- The owner asked that our own docs not name the vendor. They now say "Software Factory execution method"; the vendored skill folder, its licence and `skills-lock.json` keep the source.
- `docs/TASK_TRACKER.md`: the stale #39, #41 and #47 rows corrected, and the #51 row kept when rebasing onto `main`.

Not modified: `.github/pull_request_template.md`. Its checklist stays the author's Definition of Done; the review verdict lives in `review-log.md`. Changing the template is not needed for this scope.

## Components And Flow

The process after this Work Order:

1. A GitHub issue is the Work Order (stations 1–2).
2. The builder agent loads the skill, runs `init-wo-execution.sh --work-order-number WO-<issue>`, gathers context into `context.md` and writes `implementation-plan.md` (station 3). The plan summary also goes into the issue, so the approval gate (`status:awaiting-approval`) still works on GitHub.
3. The builder agent implements and ticks `checklist.md` as it goes (station 4).
4. CI runs (station 5).
5. A **review subagent** with fresh context gets the changed-paths list (merge base with `main` → HEAD). It runs the six review dimensions and appends a round to `review-log.md`. If the verdict is `CHANGES_REQUESTED`, the builder fixes and a fresh subagent runs a new round (station 6).
6. Merge happens only when CI is green and the latest verdict is `APPROVED` (station 7). The `.sw-factory/WO-<n>/` folder lands in the same squash commit.

Record mapping (no MCP connected):

| Software Factory record | Repo equivalent |
|---|---|
| Knowledge Base | `docs/existing-system/` and `docs/` |
| Requirements | `docs/PRD.md` acceptance criteria |
| Blueprints | ARCHITECTURE, API_SPEC, DATABASE_DESIGN, UI_DESIGN, ADRs |
| Work Order | GitHub issue |
| Feedback / Themes | GitHub issues labelled `type:bug` |

## Steps

1. **Commit the skill:** `.claude/skills/software-factory/` and `skills-lock.json`, unchanged, plus the upstream MIT `LICENSE`.
2. **`.sw-factory/README.md`:** explain the folder. Can be done in parallel with step 3.
3. **SOFTWARE_FACTORY.md:** add the method section and update stations 3 and 6 and the agent workflow.
4. **AGENTS.md and CONTRIBUTING.md:** align them with step 3.
5. **README.md:** add the badge, factory map, sketch, highlights and admin note; update the status and docs table rows.
6. **TASK_TRACKER.md:** add the change-log line.
7. **Review:** spawn a review subagent for the changed paths; it writes Round 1 in `review-log.md`. Fix any blocking findings and re-review.
8. **Deliver:** commit, push, open a PR (`Closes #49`), wait for CI to be green, then merge after `APPROVED`.

## Testing

Docs-only change, so there are no new automated tests. Checks:
- **Links:** every relative markdown link in the changed files resolves to an existing file or anchor. A small script checks `](path)` targets in README.md, AGENTS.md, CONTRIBUTING.md, docs/SOFTWARE_FACTORY.md and `.sw-factory/README.md`.
- **Mermaid:** the README sketch uses the same `flowchart LR` syntax as ARCHITECTURE.md §1. The reviewer checks it renders on the GitHub PR page.
- **Skill integrity:** `npx skills ls` lists `software-factory`. `skills-lock.json` matches the installed copy, since no files in the skill were edited (`git diff` shows no changes to the skill after install).
- **No secrets:** the README names the admin env vars only. A grep confirms no values from `.env` appear in the diff.
- **CI:** all jobs must stay green. The parity sweep is unaffected, because TEST_CASES and the parity matrix are not changed.
