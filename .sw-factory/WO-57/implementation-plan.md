<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-57

**Work Order:** WO-57 — Add the /factory loop
**Created At (UTC):** 2026-12-10T15:57:35Z

## Summary

Add `/factory`, an automated loop of Claude Code subagents: spec-writer, builder, four parallel reviewers, then approver and merge. Its durable state is `factory/board.json`, and a self-contained dashboard polls that file. After this, new features run through the loop, with records in `factory/jobs/<job-id>/`.

## Code Reuse And Package Structure

- Reuse: the repo's gates (`./mvnw verify`, `npm run check`, `npm run build`, CI), the PR template, `docs/UI_DESIGN.md` and `docs/GOVERNING_PRINCIPLES.md` as the reviewers' checklists.
- New: `.claude/skills/factory/SKILL.md`; `.claude/agents/{spec-writer,builder,security-reviewer,ux-reviewer,ui-reviewer,code-reviewer,approver}.md`; `factory/{board.json,dashboard.html,backlog.md,README.md}`.
- Modified: `AGENTS.md`, `docs/SOFTWARE_FACTORY.md`, `.sw-factory/README.md` (new work moves to `factory/jobs/`).

## Components And Flow

The orchestrator (the session running `/factory`) is the only writer of `board.json`. Its flow:
1. Open the issue.
2. Branch `factory/<job-id>` from main.
3. spec-writer writes `spec.md`; the orchestrator posts it on the issue.
4. `builder-<job-id>` writes `build.md` and commits.
5. Push, open a draft PR (CI starts).
6. The 4 reviewers write `round-N/review-*.md` in parallel. WAIT FOR ALL four, plus CI.
7. Any CHANGES or red CI: resume the same builder via SendMessage (max 2 rounds).
8. approver writes `decision.md`. APPROVE: squash merge. ESCALATE: `needs-human`, which `/factory approve` merges.

## Steps

1. Agent files (parallelizable with 2 and 3).
2. SKILL.md with the loop diagram, commands, rules and board schema.
3. Dashboard, board.json, backlog.md, README.md.
4. Docs: AGENTS.md, SOFTWARE_FACTORY.md, .sw-factory/README.md.

## Testing

No product code changes. Check by hand: serve `factory/` with `python -m http.server` and load the dashboard with a sample board (cards per stage, chip rows, needs-human highlight, markdown viewer); `board.json` parses. CI runs unchanged. The loop itself is exercised end-to-end by the first feature job.
