# ShopFlick v2: Software Factory

This document describes how work moves from an idea to code on `main`. Every change goes through the same line, whether it is large or small and whether a person or an AI agent makes it.

```mermaid
flowchart LR
  A[1. Intake<br/>issue] --> B[2. Spec<br/>acceptance criteria] --> P[3. Plan<br/>issue + implementation-plan.md] --> G{Plan<br/>approved?}
  G -- yes --> C[4. Build<br/>branch + code + tests] --> D[5. Verify<br/>CI gates] --> E[6. Review<br/>4 independent reviewers] --> F[7. Merge<br/>squash, closes issue] --> R[8. Release<br/>tag + images]
  G -- no --> P
  C -- plan was wrong --> P
  D -- red --> C
  E -- changes requested --> C
```

## The inputs

| Document | Role in the factory |
|---|---|
| [GOVERNING_PRINCIPLES.md](GOVERNING_PRINCIPLES.md) | The boundaries. Every PR is reviewed against them |
| [PRD.md](PRD.md) | What to build, with acceptance criteria (`F<n>-AC<m>`) |
| [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md) | Every v1 behaviour and what v2 does with it |
| [ARCHITECTURE.md](ARCHITECTURE.md), [API_SPEC.md](API_SPEC.md), [DATABASE_DESIGN.md](DATABASE_DESIGN.md), [ADRs](adr/) | How v2 is built, and why |
| [UI_DESIGN.md](UI_DESIGN.md) | Design system, route map, page patterns, accessibility rules |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Phases, tasks, dependencies and acceptance criteria |
| [TASK_TRACKER.md](TASK_TRACKER.md) | Live status of every task |
| [TEST_STRATEGY.md](TEST_STRATEGY.md), [TEST_CASES.md](TEST_CASES.md) | How each phase is tested, and the test case catalogue |
| [AGENTS.md](../AGENTS.md) | The operating manual for AI agents. `CLAUDE.md` imports it |
| [`/factory` skill](../.claude/skills/factory/SKILL.md) + [agents](../.claude/agents/) | The automated loop that runs every station for a job ([below](#the-factory-loop)) |
| [existing-system/](existing-system/) | How v1 behaves, defects included |

## Stations

### 1. Intake: open an issue

Use a template from `.github/ISSUE_TEMPLATE/`:
- **Feature:** a PRD item (`F0`–`F12`) or an implementation phase. New ideas need a PRD change first.
- **Bug:** steps to reproduce, expected result, actual result.
- **Chore:** tooling, dependencies, or refactoring with no change in behaviour.

**Definition of Ready:** the issue has a clear goal, testable acceptance criteria, a PRD reference (for features), a plan (station 3), and `type:` and `area:` labels.

### 2. Spec: write acceptance criteria

Acceptance criteria go in the issue as a checklist. Copy them from the PRD, where each has an ID. Write each item so it can become a test:

> - [ ] F4-AC3 `POST /api/cart/items` for a product already in the cart returns `409` with code `CART_ITEM_EXISTS`
> - [ ] F4-AC9 A signed-out request returns `401`

### 3. Plan: the issue and implementation-plan.md

Before creating the branch, fill in the plan section of the issue. [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) already has a draft for each phase. Copy it and sharpen it. In the [/factory loop](#the-factory-loop) the plan is `spec.md`, written by the spec-writer and posted on the issue before any code changes.

| Part | What to write |
|---|---|
| API | Each endpoint added or changed: method, path, request, response, and who may call it |
| Data | The migration file (`V<n>__<what>.sql`) and what it adds |
| UI | Pages and components, with their loading, empty and error states |
| Tests | The test case IDs from [TEST_CASES.md](TEST_CASES.md), including 401/403/404 and the risks below |
| Risks | What could go wrong, and how the plan handles it |
| Out of scope | What this issue will not do |

**The six risk questions.** Ask each one. Every one of them caught a real bug after merge in an earlier rebuild of this app.

| Question | Example |
|---|---|
| **Two at once** | The same request arrives twice, from two tabs, or races another request (double checkout, double sign-up) |
| **Whose data** | Can a user reach someone else's data, or see data cached for the previous user after switching accounts? |
| **Bad input** | Empty, too long, another script, a hand-edited URL, an open redirect in `?next=` |
| **Limits** | The 8th image, the last page, the last unit in stock, an empty cart |
| **Stale views** | Which other screens now show out-of-date data (stock on the product page after an order, header cart badge)? |
| **Failure** | What does the user see if the request fails or the network drops? |

Plan only for what a real user or attacker could trigger. A guard against something impossible is code to maintain with nothing in return.

**Approval gate.** A person reads the plan of a feature issue before building starts. While a plan waits for that review, the issue carries `status:awaiting-approval`.

For a **bug**, the plan is the cause, the test that will fail before the fix, and the fix.

If building shows the plan was wrong, update the issue first, then the code. The PR is checked against the plan.

### 4. Build: branch, code, tests

```bash
git switch main && git pull
git switch -c feat/5-cart                 # <type>/<issue>-<slug>
# code + tests, in small commits in Conventional Commit style
./backend/mvnw -f backend/pom.xml verify  # backend tests + coverage gate
npm --prefix frontend run check           # lint + typecheck + tests
git push -u origin feat/5-cart
gh pr create --fill                       # then complete the template
```

### 5. Verify: CI gates

Opening a PR runs `.github/workflows/ci.yml`:

| Job | Gate |
|---|---|
| `backend` | `mvnw verify`: compile, unit + integration + ArchUnit tests, JaCoCo (≥ 80 % lines, ≥ 90 % in services) |
| `frontend` | `npm ci`, `lint`, `typecheck`, `test --coverage`, `build` |
| `e2e` | Playwright against `docker compose up` (required from Phase 3) |
| `docker` | Both images build |

`main` is protected. A PR can merge only when the required jobs pass and every review conversation is resolved.

### 6. Review: independent review

The [PR template](../.github/pull_request_template.md) asks the author to confirm the Definition of Done ([Principles §7](GOVERNING_PRINCIPLES.md#7-definition-of-done)). The reviewer checks the diff against the issue's acceptance criteria, its plan, the principles and the parity matrix.

**The reviewer is never the author.** In the [/factory loop](#the-factory-loop), four reviewer agents with fresh context (security, UX, UI design, code) review each round in parallel. Each writes `factory/jobs/<job-id>/round-N/review-<name>.md`, which starts with a verdict:
- `VERDICT: PASS`: no blocking findings.
- `VERDICT: CHANGES`: the same builder is resumed to fix every blocking finding, and all four reviewers run again on the next round (at most 2 rounds).

Then the **approver** writes `decision.md`: `APPROVE` or `ESCALATE`. When a person builds a change by hand, the reviewer is another person or the reviewer agents.

Findings that need product or policy judgement go to a person instead of looping.

### 7. Merge

A PR merges only when CI is green **and** every review in the latest round is `VERDICT: PASS` **and** `decision.md` is `APPROVE` (or a person ran `/factory approve`). **Squash merge** only. The PR title (a Conventional Commit) becomes the single commit on `main`. The PR body says `Closes #<issue>`, so merging closes the issue. Then the branch is deleted and [TASK_TRACKER.md](TASK_TRACKER.md) is updated (in the same PR where possible).

### 8. Release

`main` is tagged with semantic versions (`v2.0.0-alpha.N` after each phase, `v2.0.0` at the end of Phase 9). CI builds both Docker images on every commit to `main`.

## Labels

| Label | Meaning |
|---|---|
| `type:feature`, `type:bug`, `type:chore`, `type:docs` | Kind of work |
| `area:backend`, `area:frontend`, `area:infra`, `area:docs` | Where the change lands |
| `phase:0` … `phase:9` | Implementation phase ([IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)) |
| `status:awaiting-approval` | The plan is written and waits for a person |
| `status:blocked` | Waiting on another issue or an open question |
| `prd` | Changes the PRD |
| `governance` | Changes the principles, CI gates or ADRs |
| `security` | Touches authentication, authorization or data exposure |

## The /factory loop

Since #57 the stations above run as an **automated loop**. In Claude Code, `/factory <feature>` (skill: [.claude/skills/factory/SKILL.md](../.claude/skills/factory/SKILL.md)) makes the session the **orchestrator**. The orchestrator spawns one subagent per station ([.claude/agents/](../.claude/agents/)) and is the only writer of [`factory/board.json`](../factory/README.md), which the live dashboard polls.

```mermaid
flowchart TD
  F[feature<br/>GitHub issue] --> S[spec-writer · opus<br/>spec.md]
  S --> B[builder · opus<br/>branch factory/job-id, build.md]
  B --> R1[security · opus] & R2[ux · sonnet] & R3[ui design · sonnet] & R4[code · sonnet]
  R1 & R2 & R3 & R4 --> W{WAIT FOR ALL<br/>4 reviews + CI}
  W -- any CHANGES or red CI<br/>max 2 rounds --> B
  W -- all PASS --> A[approver · opus<br/>decision.md]
  A -- APPROVE --> M[squash merge to main]
  A -- ESCALATE --> H[needs-human] -- /factory approve --> M
```

| Station | In the loop |
|---|---|
| 1. Intake | The orchestrator opens the issue, labelled `type:feature` and `prd` (new features change the PRD, [Principles 1.3](GOVERNING_PRINCIPLES.md#1-product-boundaries)) |
| 2–3. Spec and plan | **spec-writer** writes `factory/jobs/<job-id>/spec.md`: acceptance criteria, API, data, UI, tests, risks, out of scope, conflicts. It is posted on the issue as the plan. A conflict with the principles stops the job as `needs-human` |
| 4. Build | **builder** (spawned as `builder-<job-id>`) commits on `factory/<job-id>`, tests against the acceptance criteria and writes `build.md`. The orchestrator pushes and opens a draft PR |
| 5. Verify | CI runs on every push. Its result is written to `round-N/ci.md` and counts like a fifth review |
| 6. Review | **security**, **ux**, **ui** and **code** reviewers run in parallel, each writing `round-N/review-<name>.md` that starts `VERDICT: PASS` or `VERDICT: CHANGES`. The round ends only when all four files exist and CI has finished. Any CHANGES resumes the same builder (SendMessage), for at most 2 rounds |
| 7. Merge | **approver** writes `decision.md` (`APPROVE` or `ESCALATE`). APPROVE → the orchestrator squash-merges the PR once the required checks are green. ESCALATE → `needs-human`. A person answers with `/factory approve <job-id>` or `/factory rework <job-id> <note>` |
| 8. Release | Unchanged |

Rules: agents get context from files, not the conversation, and each writes only its own file. Builders never review. Jobs run one at a time. The orchestrator merges an `APPROVE`d job only if a person has told it to merge green PRs ([Principles 6.5](GOVERNING_PRINCIPLES.md#6-rules-for-ai-agents)). Otherwise it stops after the decision and asks.

## Retired: the Software Factory execution method

From #49 to #57, Work Orders were executed with the 8090 `software-factory` skill, with records in `.sw-factory/WO-<n>/` (checklist, context, implementation plan, review log). #57 replaced that method with the `/factory` loop and removed the skill. The `.sw-factory/` folder stays as a read-only archive ([.sw-factory/README.md](../.sw-factory/README.md)). Do not create new Work Order folders there.

## How this repository was bootstrapped

The first commit on `main` (README, `.gitignore`, `.gitattributes`) was pushed directly, because protected branches need a commit to protect. Everything after that goes through issues and PRs. The analysis and planning documents were written in PR #11 for issue #1. The required CI checks were switched on before #11 merged, and #11 predates the CI workflow, so it could never pass them. Its commits therefore reached `main` through PR #12 (Phase 1, which contains them), and #11 was closed as included in #12. Lesson: turn on required checks only after every open PR has the workflow.
