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

<!-- Subsequent rounds: copy the structure above and increment the round number. -->
