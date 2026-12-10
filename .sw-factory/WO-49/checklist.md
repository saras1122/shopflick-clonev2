<!--lint disable no-undefined-references strong-marker-->

# Work Order Execution Checklist: WO-49

**Work Order Number:** WO-49
**Work Order Title:** Adopt the Software Factory execution method
**Initialized At (UTC):** 2026-12-10T11:04:25Z

## Phase 1: Context Gathering

### Required Steps

- [x] Review work order description provided by MCP tool output
  Note: Software Factory MCP is not connected; the Work Order is GitHub issue #49, read with `gh issue view 49`.
- [x] Identify linked requirements and blueprints
  Note: requirements = issue #49 scope/acceptance + GOVERNING_PRINCIPLES §6–§7; blueprints = SOFTWARE_FACTORY.md, AGENTS.md, README.md (see `context.md`).
- [x] Review every connected requirements document
- [x] Review every connected blueprint document
- [x] Follow `@…` mentions **and links** to other blueprints in linked documents and read each referenced blueprint via MCP
  Note: followed repo links instead of MCP: CONTRIBUTING.md, ARCHITECTURE.md §1, the PR template, the installed skill files.
- [x] Review every referenced blueprint discovered that way; add them to **Referenced Blueprints** in `context.md`
- [x] Extract acceptance criteria from requirements
  Note: (1) skill installed and committed; (2) `.sw-factory/WO-49/` complete, every item `[x]`/`[SKIP]`, final verdict `APPROVED` by a separate review subagent; (3) SOFTWARE_FACTORY.md, AGENTS.md, README (and CONTRIBUTING, which summarises the process) consistent; (4) CI green.
- [x] Identify architecture path from blueprints (components, contracts, composition)
  Note: docs-only; the "architecture" is the process: stations 1–8 in SOFTWARE_FACTORY.md, with station 6 now run by a review subagent and recorded in `review-log.md`.
- [x] `context.md` is filled or updated with `execution/scripts/update-context-index.sh` for Work Order, connected requirements, connected blueprints, referenced blueprints, and known delivery links

- [x] **Certification: Phase 1 complete. Proceeding to Phase 2.**

## Phase 2: Planning And Implementation

### Implementation Plan

(see `execution/writing-implementation-plans.md`)

- [x] Implementation plan documented in `implementation-plan.md`
  Note: written before any change except the skill install (bootstrap: the init script ships inside the skill); summary posted on issue #49.
- [x] Testing section documented in `implementation-plan.md`

### Implementation

- [x] Implemented changes are scoped to the Work Order
  Note: changed files are only the skill (plus its LICENSE), `skills-lock.json`, `.sw-factory/`, README, AGENTS, CONTRIBUTING, SOFTWARE_FACTORY, IMPLEMENTATION_PLAN (one anchor link) and TASK_TRACKER (`git diff --name-only main...HEAD` checked). No product code.
- [SKIP] Tests added or updated for changed behavior
  Skip reason: documentation and agent configuration only; no runtime behaviour changes. Verified instead by the plan's checks: 0 broken relative links or anchors across the changed docs (README, AGENTS, CONTRIBUTING, SOFTWARE_FACTORY, IMPLEMENTATION_PLAN, `.sw-factory/README.md`), no secret values in the change (the only `.env` value it contains is the public `http://localhost:3000`, which is also in `.env.example`), `npx skills ls` lists `software-factory`.
- [x] Documentation, generated files, fixtures, migrations, or config updated where relevant
  Note: TASK_TRACKER change log updated; CONTRIBUTING aligned with SOFTWARE_FACTORY.

- [x] **Certification: Phase 2 complete. Proceeding to Phase 3.**

## Phase 3: Review And Verification

### Review

- [x] Review subagent spawned per `execution/review.md` and returned a verdict
  Note: three rounds, each by a fresh review subagent: Round 1 CHANGES_REQUESTED, Round 2 APPROVED with advisories, Round 3 (the post-approval commit c8031f7) APPROVED. See `review-log.md`.
- [x] All acceptance criteria from the Work Order and linked requirements are satisfied
  Note: the four criteria in the Phase 1 note above, confirmed by the reviewer in Rounds 2 and 3; CI is green on c8031f7.
- [x] Architecture is aligned with linked blueprints, or documented drift is accepted
  Note: no code or architecture change; the process docs (SOFTWARE_FACTORY, AGENTS, CONTRIBUTING) agree with each other (Round 2).
- [x] Exploratory pass on user-visible or external behavior — not only automated tests; for browser apps, use browser-based testing if available. Brief notes in `review-log.md` or evidence.
  Note: no runtime behaviour. The external behaviour is the installed skill (`npx skills ls` lists `software-factory`) and the docs, whose links and anchors the reviewers followed in Rounds 1 to 3.
- [x] Latest `review-log.md` verdict is `APPROVED`
  Note: Round 3. Its optional advisories A14 (IMPLEMENTATION_PLAN missing from the link-check list) and A15 (plan step 1 did not mention the LICENSE) were applied as worded by the reviewer; they change only this record.

- [x] **Certification: Phase 3 complete. Proceeding to Final Completion.**

## Final Completion Check

- [x] All phase certifications above are complete
- [x] Checklist is fully filled out with evidence
- [x] Review log is complete (`review-log.md`)
- [x] Implementation plan was followed (`implementation-plan.md`)
  Note: with the changes listed under "Added during review" in the plan.
- [x] All intended files are present in the working tree
- [x] Work order status updated to `in_review`
  Note: `context.md` Current Status; PR #50 open for merge.
