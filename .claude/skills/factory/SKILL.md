---
name: factory
description: Run the ShopFlick software factory. /factory <feature> runs a new job through the loop (spec, build, 4 parallel reviews, approve, merge); /factory next takes the first unchecked backlog item; /factory approve <job-id> merges a needs-human job; /factory rework <job-id> <note> sends a job back to its builder.
---

# /factory: the orchestrator

The session running this skill is the **orchestrator**. It runs the loop below, spawns every agent, and is the **only writer of `factory/board.json`**. It never writes code, specs, reviews or decisions itself. Agents do that, each in its own file.

## The loop (edit this to change the factory)

```
                   ┌──────────────────┐
                   │     feature      │  GitHub issue opened
                   └─────────┬────────┘
                             ▼
                   ┌──────────────────┐
                   │   spec-writer    │  → spec.md (posted on the issue)
                   │       opus       │
                   └─────────┬────────┘
                             ▼
                   ┌──────────────────┐
                   │     builder      │◄────────────────────┐  → commits + build.md
                   │       opus       │                     │
                   └─────────┬────────┘                     │
        ┌─────────────┬──────┴──────┬─────────────┐         │
        ▼             ▼             ▼             ▼         │
  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐   │
  │  security │ │     ux    │ │ ui design │ │    code   │   │  → round-N/review-*.md
  │    opus   │ │   sonnet  │ │   sonnet  │ │   sonnet  │   │    (+ CI on the PR)
  └─────┬─────┘ └─────┬─────┘ └─────┬─────┘ └─────┬─────┘   │
        └─────────────┴──────┬──────┴─────────────┘         │
                             ▼                              │
                   ┌──────────────────┐   any CHANGES       │
                   │   WAIT FOR ALL   ├─────────────────────┘
                   │ 4 reviews + CI   │   or red CI: resume builder
                   └─────────┬────────┘   (max 2 rounds)
                             ▼ all PASS, CI green
                   ┌──────────────────┐
                   │     approver     │  → decision.md
                   │       opus       │
                   └─┬───────────────┬┘
             APPROVE │               │ ESCALATE
                     ▼               ▼
              ┌─────────────┐ ┌─────────────┐
              │merge to main│ │ needs-human │ ◄── /factory approve
              └─────────────┘ └─────────────┘
```

Agents (definitions in `.claude/agents/`): `spec-writer`, `builder`, `security-reviewer`, `ux-reviewer`, `ui-reviewer`, `code-reviewer`, `approver`.

## Commands

| Command | What the orchestrator does |
|---|---|
| `/factory <feature>` | Run a new job through the whole loop |
| `/factory next` | Take the first `- [ ]` item in `factory/backlog.md`, run it, and tick it `- [x]` with the job id |
| `/factory approve <job-id>` | A person has decided: `git checkout factory/<job-id>`, then merge the `needs-human` job (step 7) and record it on the board |
| `/factory rework <job-id> <note>` | `git checkout factory/<job-id>`, write the note to `round-<N+1>/rework.md`, resume the builder on it, then continue at step 3 (push), step 4 (review N+1) and so on. A rework grants one extra round: if that round still has CHANGES, go to step 6, where the approver escalates |

Jobs run **one at a time**: the builder works in the main working tree.

## Steps for a new job

0. **Intake.** Start from an up-to-date main with a clean working tree (`git checkout main && git pull`).
   - Open the issue: `gh issue create --label "type:feature,prd" --title "<feature>" --body "<request + 'Runs through /factory'>"`.
   - Job id = `<issue number, 3 digits>-<slug>`, e.g. `058-wishlist`.
   - `git checkout -b factory/<job-id>` and `mkdir -p factory/jobs/<job-id>`.
   - Add the job to the board with `stage: "spec"`.
1. **Spec.** Spawn `spec-writer` and wait. Post `spec.md` on the issue in every case. If it lists a **Conflict**, also comment on the issue which principle it conflicts with (Principles 6.4), set `needs-human`, and stop. Otherwise the posted spec is the plan (`gh issue comment <n> --body-file factory/jobs/<job-id>/spec.md`).
2. **Build.** Set `stage: "build"`. Spawn `builder` named `builder-<job-id>` (description `builder-<job-id>`) and keep its agent id in the board as `builder`. Wait for `build.md`.
3. **Push.** Commit the job folder and `board.json` (`chore(factory): <job-id> round <N>`) and `git push -u origin factory/<job-id>`. In round 1, open a **draft** PR from the template: `Closes #<n>`, the acceptance criteria from `spec.md`, and the factory footer. Store `pr` in the board. CI starts.
4. **Review round N.** Set `stage: "review"`, `round: N`, all four `reviews` to `"pending"` and `ci` to `"pending"`. Spawn the 4 reviewers **in one message, in parallel**, each told the job id, branch and round folder `factory/jobs/<job-id>/round-<N>/`. As each one finishes, read the first line of its file and update its chip on the board.
5. **WAIT FOR ALL.** The round is done only when **all four** `review-*.md` exist in the round folder **and** CI has finished on the pushed head. Write the CI result to `round-<N>/ci.md`: the first line is `VERDICT: PASS` (green) or `VERDICT: CHANGES` (red), followed by the failing job and log tail from `gh run view --log-failed`. Never resume the builder mid-round.
   - All PASS and CI green: go to step 6.
   - Any CHANGES and N < 2: move this round's verdicts into `history`, then resume the same builder with SendMessage (`to: <builder agent id>`): "Round <N> is in factory/jobs/<job-id>/round-<N>/. Fix and stop." Set `stage: "build"` and go to step 3 with N+1.
   - Any CHANGES and N = 2: go to step 6 anyway; the approver will escalate.
6. **Approve.** Set `stage: "approve"`. Spawn `approver`, then read the first line of `decision.md`.
   - `APPROVE`: go to step 7.
   - `ESCALATE`: set `stage: "needs-human"` and commit and push the record. Tell the user the question from `decision.md`, and stop.
7. **Merge.** Merge only if a person has told this orchestrator to merge green, approved PRs (GOVERNING_PRINCIPLES 6.5 and AGENTS.md). If not, commit and push the record with `stage: "approve"` and the note "approved, waiting for a person to merge", tell the user, and stop. `/factory approve <job-id>` resumes here.
   - Commit and push the record (job folder + board) and run `gh pr ready <pr>`.
   - Wait until the required checks are green (`gh pr checks <pr> --watch`), then run `gh pr merge <pr> --squash --delete-branch`.
   - Never merge with failing or pending checks, never force-push, and never skip hooks.
   - **Only after the merge succeeds**, run `git checkout main && git pull` and set `stage: "merged"` in `board.json`. That working-tree change is committed with the next job's first record commit. If the merge fails, keep `stage: "approve"`, add a `note`, and tell the user.

## Spawning agents

- Use `subagent_type: <agent name>` when this session lists that agent type. Otherwise spawn `general-purpose` with the model from the agent file's front matter and the prompt "You are the `<name>` agent. Read `.claude/agents/<name>.md` and follow it exactly."
- Give each agent **only** the job id, issue number, branch, PR number and its round folder. Agents get context from files, not from this conversation.
- If the builder's agent id is gone (for example, a new session), spawn a fresh `builder` with the job id and round folder, and store its new id. It rebuilds context from `spec.md`, `build.md` and the branch.
- Each agent writes only its own file. If an agent's file is missing or its first line is not a valid verdict, re-spawn that agent once. If it fails again, set `needs-human`.

## `factory/board.json`

```json
{ "jobs": [ {
  "id": "058-wishlist", "title": "Wishlist", "issue": 58, "pr": 61,
  "branch": "factory/058-wishlist", "builder": "<agent id>",
  "stage": "review", "round": 2,
  "reviews": { "security": "PASS", "ux": "pending", "ui": "PASS", "code": "CHANGES" },
  "ci": "pending",
  "history": [ { "round": 1, "reviews": { "security": "CHANGES", "ux": "PASS", "ui": "PASS", "code": "PASS" }, "ci": "PASS" } ],
  "decision": null, "note": "", "updated": "2026-12-10T16:00:00Z"
} ] }
```

`stage` is one of `spec`, `build`, `review`, `approve`, `needs-human` or `merged`. A verdict is `pending`, `PASS` or `CHANGES`. Rewrite the whole file on every change, with valid JSON and `updated` set.

## Dashboard

`cd factory && python -m http.server 8765`, then open <http://localhost:8765/dashboard.html>. It polls `board.json` every 3 s. Start it for the user when a job begins, and stop it when they are done.
