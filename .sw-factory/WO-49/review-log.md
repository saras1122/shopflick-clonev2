<!--lint disable strong-marker-->

# Review Log: WO-49

**Work Order:** WO-49 — Adopt the Software Factory execution method
**Initialized At (UTC):** 2026-12-10T11:04:25Z

This file records review and verification rounds. Append new rounds; do not overwrite prior rounds.

---

## Round 1

Reviewer: one independent review subagent with fresh context (not the builder). It covered all 21 changed paths (`git diff --name-only main...HEAD`, base `main`, PR #50) as a single bucket: every path is documentation or agent configuration, and the main risk is contradiction *between* documents (SOFTWARE_FACTORY, AGENTS, CONTRIBUTING, README, `.sw-factory/README.md`, GOVERNING_PRINCIPLES, the skill). Splitting into buckets would have hidden exactly those contradictions. The 10 skill files were checked against upstream, not reviewed as authored prose.

### Requirements Alignment

All six deliverables of issue #49 are present: skill installed and committed with `skills-lock.json` (1); `.sw-factory/WO-49/` with all four files, committed (2, 6); independent review subagent described in SOFTWARE_FACTORY station 6, AGENTS and CONTRIBUTING (3); record mapping table in SOFTWARE_FACTORY §8090 method (4); README badge, factory map, sketch, highlights, admin env var names, Status update and OPEN_QUESTIONS rewording (5). Exclusions respected: 0 files under `backend/` or `frontend/` changed, no screenshots, no `.sw-factory` folders for #1–#48, no MCP connection (and the docs say so). Acceptance item "CI is green" is not met yet; see Tests And Build A6.

**Blocking:** none.

**Advisory:** none (see A6 for the CI acceptance item).

### Blueprint Alignment

**Blocking:**

- **B1 — `docs/SOFTWARE_FACTORY.md` §8090 Software Factory method, `AGENTS.md` new hard rule (internal consistency of the adopted method).** AGENTS.md now requires every Work Order to be executed "with the `software-factory` skill", but the skill contains MCP-only instructions that the repo docs do not map, so an agent following both literally hits a conflict or improvises: `SKILL.md` "Record authoring … If the Software Factory MCP is unavailable, **stop and tell the user**" (applies whenever a requirement or blueprint is created or changed, i.e. any WO that edits PRD.md, API_SPEC.md, ARCHITECTURE.md, DATABASE_DESIGN.md, UI_DESIGN.md or an ADR, which most feature WOs do); "read every referenced Blueprint through the Software Factory MCP"; `execute-work-order.md` §7 "Using the Software Factory MCP update the Work Order status to `in_review`"; checklist items "provided by MCP tool output" / "via MCP". The mapping table covers *records* but not these *operations*. WO-49 itself had to improvise (status kept in `context.md`, checklist notes "followed repo links instead of MCP"). **Fix:** add a short "Where the skill says MCP" paragraph or table to the §8090 method section, e.g. read a record → read the repo file; record writing rules → AGENTS.md, the doc's existing conventions, `docs/adr/0000-template.md`; create/change a record → edit the repo file in the WO's PR (the "stop if the MCP is unavailable" rule does not apply because the repo records stand in for the platform); update WO status → `**Current Status:**` in `context.md` (plus the open PR / TASK_TRACKER line); checklist "via MCP" items → tick with a note naming the repo source. Point the AGENTS.md rule at that paragraph.

**Advisory:**

- **A1 — `docs/SOFTWARE_FACTORY.md` mermaid flow and station headings (stale labels).** The flow still labels station 6 "6. Review<br/>PR checklist" and station 3 "3. Plan<br/>in the issue", and the headings remain "### 3. Plan: write it in the issue" / "### 6. Review: PR checklist", while the text now says the full plan lives in `implementation-plan.md` and the review is an independent subagent verdict in `review-log.md`. The plan chose "mermaid flow unchanged", but the labels now under-describe the station. **Fix:** relabel, e.g. "6. Review<br/>independent, review-log" and "3. Plan<br/>issue + implementation-plan.md" (anchors `#8090-software-factory-method` and `#6-rules-for-ai-agents` are unaffected; check no doc links to `#6-review-pr-checklist` or `#3-plan-write-it-in-the-issue` before renaming headings).
- **A2 — `CONTRIBUTING.md` step 5 vs GOVERNING_PRINCIPLES 6.5 and AGENTS.md (who merges, who reviews).** "The PR is squash-merged once the verdict is `APPROVED`" drops the old "The owner … squash-merges" and no longer says who decides, which reads as automatic merge on `APPROVED`; Principles 6.5 keeps the merge decision with a person unless they delegated it. Also CONTRIBUTING allows "a person, or a separate review subagent" to write the verdict, AGENTS.md says "A separate review subagent writes `review-log.md`", and SOFTWARE_FACTORY scopes the subagent to "when an AI agent builds the change"; for a person-built change it is unclear whether a `review-log.md` round is required and who writes it. **Fix:** CONTRIBUTING step 5: "A person squash-merges it (or an agent a person has told to merge green, `APPROVED` PRs)"; state one rule for who writes `review-log.md` for person-built changes and use it in all three files.

### Architecture And Conventions

Factual claims in README "Engineering highlights" were verified against the code: conditional `UPDATE … WHERE p.id = :id AND p.stock >= :quantity` (`ProductRepository.takeStock`), cart lines sorted by product id before taking stock and per-user lock (`OrderService` lines 80, 96), concurrency tests TC-ORD-13/14/15 for double checkout, last unit and deadlock (`OrderConcurrencyTest`), ADR-0006 exists; JaCoCo `coverage.line.minimum` 0.80 and `coverage.service.line.minimum` 0.90 (`backend/pom.xml`); ArchUnit rules for controllers→services (no repositories/entities), no entities exposed, DTOs without entities, injected `Clock` (`ArchRules.java`); parity sweep step and backup/restore drill in `.github/workflows/ci.yml`; Playwright projects at 1280 and 360 px with axe (`frontend/playwright.config.ts`, `frontend/e2e/a11y.ts`); OPEN_QUESTIONS has 17 questions, all "Default accepted (2026-12-09)"; `SHOPFLICK_ADMIN_EMAIL` / `SHOPFLICK_ADMIN_PASSWORD` match DEVELOPER_GUIDE, `application.yml` and `docker-compose.yml`; `/admin-panel` route exists; v1 unauthenticated stock/admin endpoints are documented in `docs/existing-system/`; reduced-motion handling exists in `globals.css` and components. Issues #36–#48 are the post-release UI/fix work. TASK_TRACKER has the change-log line.

**Blocking:** none.

**Advisory:**

- **A3 — `README.md` Status list (readability).** "(#36–#48)" is attached to the last bullet only, so it reads as if sorting took #36–#48. **Fix:** put the range on the lead-in: "Since the release (#36–#48):".
- **A4 — `README.md` admin sign-in note (accuracy for the non-Docker path).** It directly follows the "Without Docker" line and says the admin comes from the variables "in `.env`"; `./mvnw spring-boot:run` does not read `.env`. **Fix:** "in `.env` (Docker Compose); without Docker, set them in the backend's environment (DEVELOPER_GUIDE §5)".
- **A5 — `docs/TASK_TRACKER.md` (scope).** The PR also rewrites the unrelated #47 row ("in review" → "merged in #48"), which is correct, but leaves the equally stale #39 and #41 rows ("in review", although #40 and #42 merged). **Fix:** either leave unrelated rows alone or correct all stale rows together and say so in the PR body; not worth a separate issue.

### Tests And Build

**Commands run:**

- `git diff --name-only main...HEAD`; `git diff main...HEAD -- <each authored path>`; `git status --short`
- `gh issue view 49`; `gh issue view 49 --comments`; `gh issue view 36|37|39|40|41|42` / `gh pr view` (state check)
- Relative-link and anchor check (own script, GitHub slug rules, fenced code skipped): `node <scratchpad>/linkcheck.mjs E:/shopflick-rebuildv2 README.md AGENTS.md CONTRIBUTING.md docs/SOFTWARE_FACTORY.md docs/TASK_TRACKER.md .sw-factory/README.md .sw-factory/WO-49/context.md .sw-factory/WO-49/implementation-plan.md .sw-factory/WO-49/checklist.md` → 110 relative links, 1 reported, a false positive (`](path)` inside inline code in `implementation-plan.md` line 83). 0 real broken links or anchors.
- Mermaid: manual syntax check of the README `flowchart LR` block (circle node, quoted `<br/>` labels, quoted edge label, cylinder node) against the same constructs in `docs/ARCHITECTURE.md` §1. Valid syntax; GitHub rendering not checked in a browser.
- `npx -y skills ls` → `software-factory .\.claude\skills\software-factory`, Agents: Claude Code, Source: 8090-inc/software-factory-plugin.
- Upstream integrity: for each of the 10 skill files, `gh api repos/8090-inc/software-factory-plugin/contents/plugins/software-factory/skills/software-factory/<file>?ref=d552bb3e… --jq .content | base64 -d | sha256sum` vs `git show HEAD:<file> | sha256sum` → 10 match, 0 differ.
- `gh pr checks 50`; `gh run view 48532164833 --json status,conclusion,jobs`; `gh api --allow-escape-sequences repos/saras1122/shopflick-clonev2/actions/jobs/149102064117/logs` (backend failure log); `gh run list --branch main --workflow ci.yml --limit 5`
- `cd backend && ./mvnw -q -Djacoco.skip=true -Dtest=PasswordResetIntegrationTest test` (reproduce the backend failure locally)
- Claim checks with `grep`/`sed` on `ProductRepository.java`, `OrderService.java`, `OrderConcurrencyTest.java`, `backend/pom.xml`, `ArchRules.java`, `.github/workflows/ci.yml`, `frontend/playwright.config.ts`, `docs/OPEN_QUESTIONS.md`, `docs/DEVELOPER_GUIDE.md`, `application.yml`, `docker-compose.yml`, `docs/existing-system/*.md`, `frontend/src` (reduced motion)
- `.env` check (values never printed): count of `.env` values (length ≥ 6) found in `git diff main...HEAD` + `git diff` → 5 checked, 1 found; key name only printed for the match.
- `stat` mtimes of the skill, `skills-lock.json` and `.sw-factory/WO-49/*` (bootstrap order check).

CI state at review time (`gh pr checks 50`): frontend pass, docker pass, CodeQL pass, codeql (javascript-typescript) pass, GitGuardian pass; **backend fail**; e2e and codeql (java-kotlin) pending.

**Blocking:** none attributable to this change (0 backend/frontend files changed).

**Advisory:**

- **A6 — CI `backend` job red: pre-existing baseline failure, outside this WO's scope; must be surfaced to the user.** `PasswordResetIntegrationTest.aSessionFromTheSameSecondAsTheResetEndsToo` fails at line 173 (`expected: 200 but was: 401`), 334 of 335 tests pass. Reproduced locally on this branch, whose backend is identical to `main`. The last `main` run (8d7beaa, 06:01Z today) was green, so the test likely depends on the wall clock (it pins the test clock to 2026-12-10T10:00Z and started failing after that time of day). Issue #49's acceptance "CI is green" and station 7's merge gate are therefore not met. **Fix:** do not change the test in this PR (AGENTS.md: never weaken a test; stay in scope). Open a `type:bug` issue for the backend failure, fix it there, then re-run CI on PR #50 and merge only when every required job is green.

### User-Facing Verification

**Skipped:** no

**Evidence:** The "user" is a reader of the repository. README read top to bottom: badge → intro → v1/v2 table (Process row links to `#software-factory`, which resolves) → Status → What it does → architecture sketch → Engineering highlights → Quick start → admin note → Software factory map → Documentation table → Contributing. It reads in order and every section's links resolve (link check above). Badges point to `.github/workflows/ci.yml` and `.github/workflows/codeql.yml`, which both exist, and the CI badge URL matches the PR's check runs. The mermaid sketch was syntax-checked by hand; its rendering on the GitHub PR page was not checked (no browser tool used), so that remains unverified.

**Blocking:** none.

**Advisory:** A3, A4 (above).

### Security, Privacy, And Data Safety

**Skipped:** no

Secrets: no `.env` secret appears in the change. One `.env` value matched (`SHOPFLICK_APP_BASE_URL`, the public localhost URL, which is also in `.env.example`); it is not a secret. No password, key or token patterns in the diff. The README names the admin env vars only, with no values. No personal data beyond the repo owner's public GitHub repo URLs already used in the docs.

Third-party skill: the 10 committed files match upstream byte for byte at the pinned commit `d552bb3e…`. `init-wo-execution.sh` only creates `.sw-factory/WO-<n>/` and writes four files from templates with `sed`; it refuses to overwrite existing files. `update-context-index.sh` only rewrites `context.md` with `awk`, `mktemp` and `mv`. Neither script makes network calls, uses `rm`, `eval`, `curl` or `wget`, or touches anything outside `.sw-factory/` and the system temp directory. The skill's prose tells agents to commit, push or merge only when the user or the repository workflow asks, which matches Principles 6.5.

**Blocking:** none.

**Advisory:**

- **A7 — `.sw-factory/WO-49/checklist.md`, Phase 2 `[SKIP]` reason (honesty of the record).** It says "0 `.env` values in the change", but one `.env` value (`SHOPFLICK_APP_BASE_URL`, a public localhost URL) does appear in README.md. The intent (no secrets) holds, but the evidence as written is inaccurate. **Fix:** reword to "no secret `.env` values in the change (the only match is the public localhost base URL, also in `.env.example`)".

Other honesty checks passed: the bootstrap note is consistent with file times (skill 11:04:06Z, `skills-lock.json` 11:04:09Z, folder initialised 11:04:25Z, plan 11:05:22Z, then the other docs); the plan summary was posted on issue #49; the checklist's "followed repo links instead of MCP" notes describe what was done; Phase 3 and Final items are unchecked, as expected before this verdict.

### Round 1 Verdict

- Total blocking: 1 (B1)
- Total advisory: 7 (A1–A7)
- Files reviewed: README.md, AGENTS.md, CONTRIBUTING.md, docs/SOFTWARE_FACTORY.md, docs/TASK_TRACKER.md, .sw-factory/README.md, .sw-factory/WO-49/checklist.md, .sw-factory/WO-49/context.md, .sw-factory/WO-49/implementation-plan.md, .sw-factory/WO-49/review-log.md (template), skills-lock.json; the 10 files under .claude/skills/software-factory/ checked against upstream and their scripts audited (21 changed paths in total)
- **Verdict:** CHANGES_REQUESTED

---

## Round 2

Reviewer: a new independent review subagent with fresh context (not the builder, not the Round 1 reviewer). Scope: `git diff origin/main...HEAD` at `b0896b3` (base `origin/main` = `edfe293`, which contains PR #52), 23 changed paths. The local `main` ref was stale (`8d7beaa`), so `origin/main` was used as the merge base; against the stale ref the diff wrongly includes PR #52's files. One bucket again, for the same reason as Round 1 (the risk is contradiction between documents). The owner's later request that our own docs not name the vendor was checked as an extra requirement.

Round 1 findings:

| Finding | Status | Evidence |
|---|---|---|
| B1 MCP steps unmapped | **Resolved** | SOFTWARE_FACTORY "Where the skill says MCP" table maps read Work Order → `gh issue view`, read requirements/blueprints and follow links → repo docs, `list_skills`/`read_skill` + "stop if unavailable" → edit the doc in the PR under its own conventions and the ADR template, status `in_review` → PR + `context.md`. Every MCP instruction in the skill (SKILL.md lines 23, 25, 37, 45; execute-work-order.md §3, §7; checklist template lines 13, 17, 61) is covered. AGENTS.md hard rule links to the section. One gap, see A12 |
| A1 stale station labels | **Resolved** | Mermaid labels and headings for stations 3 and 6 updated; the only inbound link to an old anchor (`docs/IMPLEMENTATION_PLAN.md` line 53) now points to `#3-plan-the-issue-and-implementation-planmd`, which resolves. No file links to `#6-review-pr-checklist` or `#8090-software-factory-method` outside Round 1 of this log |
| A2 who merges / who reviews | **Resolved**, one residue (A11) | CONTRIBUTING step 5, AGENTS hard rules, SOFTWARE_FACTORY station 6 and agent step 7 now agree with Principles 6.5: a person decides the merge unless they told the agent to; the reviewer is never the author (subagent, or a person who did not write it) |
| A3 Status range | **Resolved** | "Since the release (#36–#48):" |
| A4 admin note without Docker | **Resolved** | README says Compose reads `.env`; with `./mvnw`, export the variables first. Matches `application.yml` (`${SHOPFLICK_ADMIN_EMAIL:}`, no default) |
| A5 TASK_TRACKER stale rows | **Resolved in the file**; PR body not updated (A10) | #39, #41, #47 rows now say merged in #40, #42, #48 |
| A6 CI red | **Backend fixed** | See Tests And Build |
| A7 checklist `.env` wording | **Resolved in the checklist**; same claim still in the PR body (A10) | |

### Requirements Alignment

All six deliverables of issue #49 remain present. Vendor name: `git grep -n -i 8090 -- . ':!.claude/skills' ':!skills-lock.json'` finds matches only in Round 1 of this file (the prior reviewer's record, allowed). README, AGENTS, CONTRIBUTING, SOFTWARE_FACTORY, `.sw-factory/README.md` and the WO-49 plan are clean; the external vendor link was removed from README and `.sw-factory/README.md`. The PR title is clean ("docs: adopt the Software Factory execution method"); the first commit message `fcbfd79` still names the vendor, but squash merge replaces it with the PR title, so no action is needed. Acceptance "CI is green" is not yet met only because e2e is still running.

**Blocking:** none.

**Advisory:** none.

### Blueprint Alignment

**Blocking:** none.

**Advisory:**

- **A11 — `docs/SOFTWARE_FACTORY.md` execution-artifacts table and `.sw-factory/README.md` (Blueprint alignment: one residual wording conflict from A2).** Both say `review-log.md` is "written by the review subagent" / "by an independent review subagent", while AGENTS.md, CONTRIBUTING step 5 and station 6 allow a person who did not write the change to be the reviewer. Station 6 also reads "The review subagent follows ([`execution/review.md`](…))." (stray parentheses). **Fix:** "written by the reviewer (a review subagent, or a person who did not write the change)" in both tables; "The review subagent follows [`execution/review.md`](…)."
- **A12 — `docs/SOFTWARE_FACTORY.md` "Where the skill says MCP", record-authoring row (Blueprint alignment: mapping incomplete).** SKILL.md "Record authoring" also covers creating a Work Order, feedback item or theme, which the records table maps to GitHub issues, not `docs/`; the row only says "Edit the record in `docs/`". **Fix:** add "For a Work Order, feedback or theme, open a GitHub issue from the matching template in `.github/ISSUE_TEMPLATE/`."

### Architecture And Conventions

**Blocking:** none.

**Advisory:**

- **A8 — `.sw-factory/WO-49/implementation-plan.md` (Architecture and conventions: AGENTS.md "if the code must differ from the plan, update the plan first"; skill handoff requires the plan to reflect what landed).** The plan still says "mermaid flow unchanged" (the flow was changed for A1) and does not list the "Where the skill says MCP" table, the renamed station 3/6 headings, `docs/IMPLEMENTATION_PLAN.md`, the added skill `LICENSE`, or the TASK_TRACKER row corrections. **Fix:** update the Modified list and Components step 1 ("unchanged, plus the upstream MIT LICENSE") before ticking "Implementation plan was followed".
- **A13 — `.claude/skills/software-factory/LICENSE` (Architecture and conventions: dependency maintenance).** The file matches upstream `plugins/software-factory/LICENSE` byte for byte (sha256 `2ee31c38…`), but upstream keeps it at the plugin root, outside the pinned `skillPath`. A copy-mode `npx skills update` may rewrite the folder from the skill path and drop it. **Fix:** after any skill update, check the LICENSE is still present (one line in `.sw-factory/README.md` or SOFTWARE_FACTORY is enough); no change to the skill itself.

TASK_TRACKER after the rebase: no conflict markers; `origin/main` has 229 lines, the branch 230; the diff removes exactly 4 rows and re-adds them updated (#39, #41, #47, and the #51 row gains "merged in #52") plus 1 new WO-49 row. No lines were lost.

### Tests And Build

**Commands run:**

- `git fetch origin`; `git log --oneline origin/main..HEAD`; `git diff origin/main...HEAD --stat`; `git diff origin/main...HEAD -- AGENTS.md CONTRIBUTING.md docs/IMPLEMENTATION_PLAN.md docs/SOFTWARE_FACTORY.md docs/TASK_TRACKER.md`; `git diff fcbfd79 HEAD -- .sw-factory/WO-49/implementation-plan.md README.md .sw-factory/README.md`
- `gh issue view 49 --comments`; `gh pr view 50 --json title,body,headRefOid`
- `grep -rn -i "mcp\|list_skills\|read_skill\|in_review\|status" .claude/skills/software-factory` (every MCP instruction, checked against the mapping table)
- `git grep -n -i 8090 -- . ':!.claude/skills' ':!skills-lock.json'`; `git log --format='%s%n%b' origin/main..HEAD | grep -i 8090`
- LICENSE: `gh api repos/8090-inc/software-factory-plugin/contents/plugins/software-factory/LICENSE --jq .content | base64 -d | sha256sum` vs the working copy and `git show HEAD:…/LICENSE` → identical
- Skill integrity: for the other 10 files, `gh api …/plugins/software-factory/skills/software-factory/<file>?ref=d552bb3e… | base64 -d | sha256sum` vs `git show HEAD:<file> | sha256sum` → 10 match, 0 differ; `git diff fcbfd79 HEAD --stat -- .claude skills-lock.json` → only LICENSE added in Round 1 fixes
- Link check (own script, GitHub slug rules, fenced code and inline code skipped): `node <scratchpad>/linkcheck2.mjs E:/shopflick-rebuildv2 README.md AGENTS.md CONTRIBUTING.md docs/SOFTWARE_FACTORY.md .sw-factory/README.md docs/IMPLEMENTATION_PLAN.md docs/TASK_TRACKER.md .sw-factory/WO-49/{context,implementation-plan,checklist}.md` → 133 relative links, 0 broken. Repo-wide over every tracked `*.md` outside the skill → 287 links, 1 reported: `.github/pull_request_template.md:21` `../blob/main/…`, a pre-existing GitHub-web-relative URL not touched by this PR
- `git grep` for `#3-plan-write-it`, `#6-review-pr-checklist`, `#8090-software-factory-method`, `#software-factory-execution-method`, `#3-plan-the-issue`
- TASK_TRACKER: `grep -n "<<<<<<<\|>>>>>>>\|^=======$"`; `git diff origin/main HEAD -- docs/TASK_TRACKER.md | grep '^-'`; line counts
- `grep` on `docs/GOVERNING_PRINCIPLES.md` (6.5), `application.yml` and `DEVELOPER_GUIDE.md` (admin variables)
- `npx -y skills --help`
- `gh pr checks 50`; `gh run list --branch docs/49-software-factory-method`; `gh run view 48536602027 --json status,conclusion,jobs`; `gh run view 48533489526 --json jobs`

CI at review time (`gh pr checks 50`, head `b0896b3`, run 48536602027): backend **pass**, frontend pass, docker pass, CodeQL pass, codeql (java-kotlin) pass, codeql (javascript-typescript) pass, GitGuardian pass; **e2e pending (in progress)**. The previous run (48533489526, pre-rebase head `988af29`) failed backend and e2e from the TC-PWD-10 wall-clock test fixed in #52. A6 is resolved for backend; e2e must still finish green before merge.

**Blocking:** none.

**Advisory:**

- **A9 — `.sw-factory/WO-49/checklist.md` Phase 2 notes (Tests and build: evidence out of date).** "Implemented changes are scoped" lists the changed files without `docs/IMPLEMENTATION_PLAN.md` and the skill `LICENSE`, and the `[SKIP]` reason cites "the 5 changed docs" (now 7 docs checked, 133 links). **Fix:** update both notes.

### User-Facing Verification

**Skipped:** no

**Evidence:** README read again top to bottom: the Process row, Status, admin note and Software factory map read correctly without the vendor name and every link resolves. SOFTWARE_FACTORY read as a whole: flow → stations 3 and 6 → merge rule → agent workflow → execution method with records, artifacts and MCP mapping describe one process, consistent with AGENTS, CONTRIBUTING, `.sw-factory/README.md` and Principles 6.5 (except A11). The mermaid edits only changed label text inside existing `[...]` nodes, with no new special characters; rendering on GitHub was not checked in a browser.

**Blocking:** none.

**Advisory:**

- **A10 — PR #50 body (User-facing verification: the PR is what people read).** It still says the skill is "unchanged" (a LICENSE was added), "0 `.env` values in the change" (A7's correction not carried over), "5 changed docs", and does not mention the TASK_TRACKER corrections to the #39, #41, #47 and #51 rows (A5 asked for this). **Fix:** refresh those lines when the PR is next updated.

### Security, Privacy, And Data Safety

**Skipped:** no

No new secrets: the Round 1 fixes add only prose, a LICENSE (MIT, identical to upstream) and the admin note, which names variables and a generic `set -a && . ./.env && set +a` command, with no values. No `.env` values were printed during this review. The skill scripts are unchanged since the Round 1 audit (10 hashes match the pinned commit).

**Blocking:** none.

**Advisory:** none.

### Round 2 Verdict

- Total blocking: 0
- Total advisory: 6 (A8–A13). Round 1: B1, A1, A3, A4 resolved; A2, A5, A7 resolved with residues tracked as A11 and A10; A6 resolved for backend, e2e pending.
- Files reviewed: README.md, AGENTS.md, CONTRIBUTING.md, docs/SOFTWARE_FACTORY.md, docs/IMPLEMENTATION_PLAN.md, docs/TASK_TRACKER.md, .sw-factory/README.md, .sw-factory/WO-49/{checklist,context,implementation-plan,review-log}.md, skills-lock.json, PR #50 body; the 11 files under .claude/skills/software-factory/ checked against upstream (23 changed paths)
- **Verdict:** APPROVED (merge still needs the e2e job green)

---

## Round 3 (post-approval delta c8031f7)

Reviewer: a new independent review subagent with fresh context (not the builder, not the Round 1 or Round 2 reviewer). Scope: only `git show c8031f7` (5 files: `.sw-factory/README.md`, `.sw-factory/WO-49/{checklist,implementation-plan,review-log}.md`, `docs/SOFTWARE_FACTORY.md`). The `review-log.md` part of the delta is the Round 2 record itself and was not re-reviewed.

Round 2 findings:

| Finding | Status | Evidence |
|---|---|---|
| A8 plan out of date | **Resolved**, small residue (A15) | "mermaid flow unchanged" replaced; new "Added during review" list names the MCP table, renamed station 3/6 headings and the IMPLEMENTATION_PLAN anchor, the reviewer wording, the licence note, the LICENSE file and the TASK_TRACKER corrections |
| A9 checklist evidence | **Partly resolved** (A14) | Scope note now lists the LICENSE and IMPLEMENTATION_PLAN and the check command; the `[SKIP]` link-check list still names 5 docs |
| A10 PR #50 body | **Resolved** | Body now says the LICENSE was added, carries the corrected `.env` wording, and mentions the #39/#41/#47 rows and the #52 rebase. Same 5-doc list as A14 |
| A11 reviewer wording, stray parentheses | **Resolved** | Both tables now say "the reviewer (a review subagent, or a person who did not write the change)"; station 6 reads "follows [`execution/review.md`](…)." |
| A12 Work Order creation not mapped | **Resolved** | New first row in "Where the skill says MCP": open a GitHub issue from `.github/ISSUE_TEMPLATE/`. Templates exist (`bug.yml`, `chore.yml`, `feature.yml`) and `bug.yml` applies `type:bug`, matching the plan's Feedback / Themes mapping |
| A13 LICENSE after updates | **Resolved** | One sentence in SOFTWARE_FACTORY §execution method: check the LICENSE is still there after `npx skills update` |

### Requirements Alignment

Everything in the delta closes a Round 2 advisory; nothing new outside issue #49's scope. Vendor name: a case-insensitive `git grep` for it outside `.claude/skills` and `skills-lock.json` finds matches only in `.sw-factory/WO-49/review-log.md`, all inside Round 1 and Round 2 (lines 18–162). The delta adds none to the repo's own docs.

**Blocking:** none.

**Advisory:** none.

### Blueprint Alignment

**Blocking:** none.

**Advisory:** none. The new MCP row and the reviewer wording agree with AGENTS.md, CONTRIBUTING step 5, station 6 and the plan's record mapping.

### Architecture And Conventions

**Blocking:** none.

**Advisory:**

- **A15 — `.sw-factory/WO-49/implementation-plan.md` Steps, step 1 (Architecture and conventions: plan matches what landed).** Still says the skill is committed "unchanged" with no mention of the LICENSE. The new "Added during review" list records the LICENSE, so this is cosmetic. **Fix (optional):** "unchanged, plus the upstream MIT `LICENSE`".

### Tests And Build

**Commands run:** `git show c8031f7`; `ls .github/ISSUE_TEMPLATE/` and `grep labels` on its files; `ls` on the link targets the delta touches (`execution/review.md`, `LICENSE`, `docs/adr/0000-template.md`); `grep` for links into `SOFTWARE_FACTORY.md#…` vs its headings (`#3-plan-the-issue-and-implementation-planmd` and `#software-factory-execution-method` both resolve; the delta renames no heading); vendor-name `git grep` as above; `gh pr view 50 --json body,headRefOid` (head = `c8031f7`); `gh pr checks 50`.

CI on `c8031f7` (run 48537440060): backend, frontend, docker, CodeQL (both), GitGuardian **pass**; **e2e pending**.

**Blocking:** none.

**Advisory:**

- **A14 — `.sw-factory/WO-49/checklist.md` `[SKIP]` reason and PR #50 body testing line (Tests and build: evidence incomplete).** Both list 5 docs for the link check, but `docs/IMPLEMENTATION_PLAN.md` changed (its anchor into SOFTWARE_FACTORY is the one link this PR rewired) and Round 2 checked it with 0 broken. **Fix (optional):** add `docs/IMPLEMENTATION_PLAN.md` to both lists.

### User-Facing Verification

**Skipped:** yes. Reason: prose-only delta; the touched sentences and table rows were read in context, and no rendered output changes beyond text.

### Security, Privacy, And Data Safety

**Skipped:** no

The delta adds prose only. No secrets, no `.env` values, no new links outside the repo.

**Blocking:** none.

**Advisory:** none.

### Round 3 Verdict

- Total blocking: 0
- Total advisory: 2 (A14, A15), both optional wording fixes. Round 2: A8, A10, A11, A12, A13 resolved; A9 partly resolved (residue A14).
- Files reviewed: `.sw-factory/README.md`, `.sw-factory/WO-49/{checklist,implementation-plan}.md`, `docs/SOFTWARE_FACTORY.md`, PR #50 body (delta `c8031f7` only)
- **Verdict:** APPROVED (merge still needs the e2e job green)

---

<!-- Subsequent rounds: copy the structure above and increment the round number. -->
