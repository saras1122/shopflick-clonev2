# ShopFlick v2: Software Factory

This document describes how work moves from an idea to code on `main`. Every change goes through the same line, whether it is large or small and whether a person or an AI agent makes it.

```mermaid
flowchart LR
  A[1. Intake<br/>issue] --> B[2. Spec<br/>acceptance criteria] --> P[3. Plan<br/>issue + implementation-plan.md] --> G{Plan<br/>approved?}
  G -- yes --> C[4. Build<br/>branch + code + tests] --> D[5. Verify<br/>CI gates] --> E[6. Review<br/>independent, review-log.md] --> F[7. Merge<br/>squash, closes issue] --> R[8. Release<br/>tag + images]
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
| [`software-factory` skill](../.claude/skills/software-factory/SKILL.md) | The Software Factory execution method: checklist, context, plan and review for each Work Order ([below](#software-factory-execution-method)) |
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

Before creating the branch, fill in the plan section of the issue. [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) already has a draft for each phase. Copy it and sharpen it. The full plan is also written to `.sw-factory/WO-<n>/implementation-plan.md` before any code changes ([execution method](#software-factory-execution-method)); the issue keeps a summary, so the approval gate still works on GitHub.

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

**The reviewer is never the author.** When an AI agent builds the change, a separate **review subagent** with fresh context runs the review. When a person builds it, the reviewer is another person or a review subagent. Either way, the reviewer, not the author, writes the round in `review-log.md`. The review subagent follows [`execution/review.md`](../.claude/skills/software-factory/execution/review.md). It covers six dimensions: requirements, blueprints, architecture and conventions, tests and build, user-facing verification, and security. It appends a round to `.sw-factory/WO-<n>/review-log.md` with a verdict:
- `APPROVED`: no blocking findings.
- `CHANGES_REQUESTED`: the builder fixes every blocking finding, then a fresh review subagent runs the next round.

Findings that need product or policy judgement go to a person instead of looping.

### 7. Merge

A PR merges only when CI is green **and** the latest `review-log.md` verdict is `APPROVED`. **Squash merge** only. The PR title (a Conventional Commit) becomes the single commit on `main`. The PR body says `Closes #<issue>`, so merging closes the issue. Then the branch is deleted and [TASK_TRACKER.md](TASK_TRACKER.md) is updated (in the same PR where possible).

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

## Working with AI agents

The factory is built so that AI coding agents such as Claude Code can run it. Building and reviewing are separate roles:

1. A person gives the **builder agent** an issue number (the Work Order). The agent loads the `software-factory` skill and creates `.sw-factory/WO-<n>/` with the skill's script.
2. It gathers context (AGENTS.md, the principles, the PRD section, the parity rows, the blueprints) into `context.md` and ticks `checklist.md` as it goes.
3. It writes `implementation-plan.md`, posts the summary in the issue (station 3) and stops. A person approves it by removing `status:awaiting-approval`.
4. It creates the branch, writes the code and tests, runs the checks locally, pushes, and opens the PR with `Closes #N`.
5. CI is the gate. The agent fixes a red build by fixing the code, never by weakening tests or rules ([Principles §6](GOVERNING_PRINCIPLES.md#6-rules-for-ai-agents)).
6. A **review subagent** with fresh context reviews the change and records the verdict in `review-log.md` (station 6). The builder acts on the findings and never writes its own verdict.
7. A person makes the merge decision, unless they have told the agent to merge green PRs with an `APPROVED` review ([Principles 6.5](GOVERNING_PRINCIPLES.md#6-rules-for-ai-agents)).

## Software Factory execution method

Since [WO-49](../.sw-factory/WO-49/), Work Orders are executed with the Software Factory execution method, installed as the [`software-factory` skill](../.claude/skills/software-factory/SKILL.md) (its version is pinned in `skills-lock.json`). The skill's MIT `LICENSE` was added next to it by hand. Check that it is still there after `npx skills update`.

**Records.** The method keeps its records in the Software Factory platform, through an MCP server. That platform is not connected to this project, so the same records are kept in the repository:

| Software Factory record | In this repository |
|---|---|
| Knowledge Base | [existing-system/](existing-system/) and the other documents in `docs/` |
| Requirements | [PRD.md](PRD.md) acceptance criteria (`F<n>-AC<m>`) |
| Blueprints | [ARCHITECTURE.md](ARCHITECTURE.md), [API_SPEC.md](API_SPEC.md), [DATABASE_DESIGN.md](DATABASE_DESIGN.md), [UI_DESIGN.md](UI_DESIGN.md), [ADRs](adr/) |
| Work Order | A GitHub issue; its folder is `.sw-factory/WO-<issue number>/` |
| Feedback and Themes | GitHub issues labelled `type:bug` |

**Execution artifacts.** Each Work Order gets a folder in [`.sw-factory/`](../.sw-factory/README.md), committed with the change:

| File | Rule |
|---|---|
| `checklist.md` | Every item ends `[x]`, or `[SKIP]` with a reason. An unchecked item is an execution failure. Each phase ends with a certification line |
| `context.md` | The Work Order, requirements, blueprints and referenced blueprints, and the branch and PR |
| `implementation-plan.md` | Written before any code changes: summary, reuse, components and flow, steps, testing |
| `review-log.md` | One round per review, appended, written by the reviewer (a review subagent, or a person who did not write the change), ending `APPROVED` or `CHANGES_REQUESTED` |

**Where the skill says "MCP".** The skill is written for the Software Factory platform. In this repository each MCP step has a repo equivalent, so an agent never stops because the MCP is missing:

| The skill says | Do this instead |
|---|---|
| Create a Work Order, feedback item or theme through the MCP | Open a GitHub issue from a template in `.github/ISSUE_TEMPLATE/` (feedback and bugs: `type:bug`) |
| Read the Work Order through the MCP | `gh issue view <n>` |
| Read requirements and blueprints through the MCP, following `@…` mentions and links | Read the PRD section and the linked docs and ADRs in `docs/`, following their relative links |
| Before writing a record, read its writing rules with `list_skills` / `read_skill`; stop if the MCP is unavailable | Edit the record in `docs/` in the same PR, following that document's own conventions (IDs like `F<n>-AC<m>` and `TC-…`, the [ADR template](adr/0000-template.md)). The PR and its review are the approval |
| Set the Work Order status to `in_review` | Open the PR with `Closes #<n>`, and set `Current Status: in_review` in `context.md` |

The stations, gates and risk questions above stay as they are. The method adds a recorded checklist, a plan file, and an independent review with a written verdict. Work before WO-49 followed the earlier process. Its 20 Work Orders have retrospective records in `.sw-factory/` ([WO-53](../.sw-factory/WO-53/)), built from GitHub history and marked as such, with no invented review rounds.

## How this repository was bootstrapped

The first commit on `main` (README, `.gitignore`, `.gitattributes`) was pushed directly, because protected branches need a commit to protect. Everything after that goes through issues and PRs. The analysis and planning documents were written in PR #11 for issue #1. The required CI checks were switched on before #11 merged, and #11 predates the CI workflow, so it could never pass them. Its commits therefore reached `main` through PR #12 (Phase 1, which contains them), and #11 was closed as included in #12. Lesson: turn on required checks only after every open PR has the workflow.
