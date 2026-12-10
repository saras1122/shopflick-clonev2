<!--lint disable strong-marker-->

# Review Log: WO-57

**Work Order:** WO-57 — Add the /factory loop
**Initialized At (UTC):** 2026-12-10T15:57:35Z

This file records review and verification rounds. Append new rounds; do not overwrite prior rounds.

---

## Round 1

Reviewer: independent review subagent (did not write the change). Method: read all new and changed files, `git diff`, dashboard JS line by line, grep for dangling links. No servers started; `board.json` parses as valid JSON.

### Findings

**Blocking**

1. **`/factory rework` jumps to the wrong step.** `.claude/skills/factory/SKILL.md:59` says "resume the builder on it, then continue at step 5". Step 5 waits for four reviews that were never spawned, and nothing pushes the builder's commits. It must continue at step 3 (push), then 4 (review round N+1). It also contradicts line 77 (a round-3 rework with CHANGES would hit "N = 2" logic). Fix the target step and say what happens after a rework round that gets CHANGES.
2. **`.sw-factory/README.md:5,19` still links to and runs the deleted skill** (`.claude/skills/software-factory/SKILL.md`, `init-wo-execution.sh`). Dangling links and a command that no longer exists, outside the WO-* records. Rewrite those lines as past tense and drop the links (keep the "Retired" banner).

**Advisory**

3. `SKILL.md:58,81`: `/factory approve` and `rework` do not say to `git checkout factory/<job-id>` first, or to re-read `board.json` after a new session. The builder agent id (`SKILL.md:71`) is lost if the session ends. Add a fallback: spawn a fresh `builder` told to read the job folder and the rework note.
4. `SKILL.md:80` and `AGENTS.md:68,74`: AGENTS.md still says "Never merge a PR yourself unless a person has told you to" and "owner approves", while the factory merges on `APPROVE`. Principles 6.5 allows this only if a person explicitly said so. Add one line to AGENTS.md or SOFTWARE_FACTORY recording the standing delegation (merge green, `APPROVE`d `factory/*` jobs). Otherwise the docs contradict each other.
5. `SKILL.md:70`: a spec **Conflict** sets `needs-human` and stops with the branch uncommitted and unpushed. State that the spec is posted on the issue (principles 6.4) so the person can see it.
6. `dashboard.html:116-120`: `render()` rebuilds `#board.innerHTML` every 3 s, so a focused card loses focus and keyboard users cannot tab across cards. Skip the re-render when the JSON text is unchanged (compare `JSON.stringify`), or restore focus by `data-id`.
7. `dashboard.html:192-203`: `refreshTabs()` runs every 3 s while the drawer is open, re-fetches every file and calls `show()`, which resets `#md.innerHTML`, so the reader's scroll position jumps to the top each poll. Only re-render when the selected file's text changed.
8. `dashboard.html:76-80,209-225`: the drawer has `aria-modal` but no focus trap, and the closed drawer stays focusable (off-screen `transform` only). Add `visibility:hidden` (or `inert`) when closed, and wrap Tab inside when open. The tab buttons have `role=tab` but no `tabpanel` or arrow-key handling.
9. `dashboard.html:99-107`: `j.issue`, `j.pr`, `j.round`, `h.round` and `board.repo` are interpolated unescaped, and `j.id` goes unencoded into the fetch URL (`:187`). Values are orchestrator-written, so risk is low, but wrap them in `esc()` / `encodeURIComponent()`. (Everything else, including markdown text, titles, notes, decisions, chip classes and links, is escaped; links are limited to `https?:`.)
10. `SKILL.md:77`: when a round has CHANGES the history gets the verdicts, but the instruction does not say to clear `reviews`/`ci` for the next round (step 4 resets reviews only). Add `ci: "pending"`.

### Checks that passed

- 7 agents exist with the right models (spec-writer, builder, security, approver = opus; ux, ui, code = sonnet). Each names its inputs and the single file it writes. Reviews and `decision.md` use the required first-line formats.
- SKILL.md loop, commands, WAIT-FOR-ALL (step 5, "never resume the builder mid-round"), SendMessage resume, max 2 rounds, builder commits on `factory/<job-id>`, and the board schema all match the issue. Dashboard shows stage columns, per-round chip rows, a highlighted needs-human column and card, and a markdown drawer; polls `board.json` every 3 s.
- Merge rules match Principles 6.3 (no pending or failing checks, no force-push, no skipped hooks). Security section 3 is covered by the security-reviewer checklist.
- `board.json` is valid; `backlog.md` has four items; README, AGENTS.md, SOFTWARE_FACTORY.md, CONTRIBUTING.md, README.md and TASK_TRACKER agree on the loop. CI runs on `pull_request`, so a draft PR starts CI.

### Round 1 Verdict

- Total blocking: 2
- Total advisory: 8
- Files reviewed: .claude/skills/factory/SKILL.md, .claude/agents/*.md (7), factory/{README.md,backlog.md,board.json,dashboard.html}, AGENTS.md, CONTRIBUTING.md, README.md, docs/SOFTWARE_FACTORY.md, docs/TASK_TRACKER.md, .sw-factory/README.md, skills-lock.json
- **Verdict:** CHANGES_REQUESTED

---

<!-- Subsequent rounds: copy the structure above and increment the round number. -->

## Round 2

Reviewer: fresh independent review subagent (did not write the change). Method: re-read `.claude/skills/factory/SKILL.md`, `AGENTS.md`/`.sw-factory/README.md` diffs, `docs/SOFTWARE_FACTORY.md`, and `factory/dashboard.html` (including the new Backlog column) line by line; grep for dangling links. No servers started.

### Round 1 findings, rechecked

1. Resolved. `SKILL.md:59` now resumes the builder, then continues at step 3 (push), step 4 (review N+1), and a CHANGES result after a rework round goes to step 6 (the `N < 2` test at line 76 fails for N = 3).
2. Resolved. `.sw-factory/README.md` has no links to the deleted skill. Only a past-tense mention of `init-wo-execution.sh` remains (line 16), with no link. Grep finds no other dangling references outside the WO-* records.
3. Resolved. `SKILL.md:58,59` check out the branch. Line 89 gives a fresh-builder fallback.
4. Resolved in substance (see finding 2 below). `SKILL.md:83` and `SOFTWARE_FACTORY.md:165` now say the orchestrator merges only if a person told it to, and otherwise stops and asks. That is consistent with `AGENTS.md:68` and Principles 6.5, and it does not self-grant authority.
5. Resolved. `SKILL.md:70` posts the spec on the issue in every case and comments on a Conflict.
6. Resolved. `poll()` re-renders only when the raw text changed (`dashboard.html:144`), and `render()` restores focus by `data-id` (`:121,129`).
7. Resolved. `show()` returns early when the file and text are unchanged (`:233`), and the tab strip is rebuilt only when its signature changes (`:223`).
8. Resolved. The closed drawer is `visibility:hidden` (`:48-49`), Tab is trapped (`:276-287`), arrow keys, Home and End move between tabs (`:266-273`), and the panel is `role=tabpanel` with `aria-labelledby`.
9. Resolved. `issue`, `pr`, `round`, `id` and the repo path are escaped or encoded (`:102-112,208`).
10. Resolved. `SKILL.md:73` resets `ci` to `"pending"` for each round.

### New findings

**Blocking:** none.

**Advisory**

1. `factory/backlog.md:3` says an item is "the title, a dash, and the outcome", but every item and the parser (`dashboard.html:134`, `^([^:]+):`) use a colon. Change the sentence to "a colon". Backticks in item text also show literally in the Backlog column (only `esc()` is applied). Cosmetic.
2. `SKILL.md:79-83`: step 6 sends `APPROVE` straight to step 7, which sets `stage: "merged"` and merges. The "merge only if a person has told you to" gate sits in a paragraph after the steps. If the orchestrator stops at the gate, the board already says `merged`. Move the gate into step 7 and set `merged` only after `gh pr merge` succeeds. Also say that running `/factory` itself does not count as that instruction, unless the user said so.
3. `dashboard.html:75`: `aria-live="polite"` wraps a status that includes the clock time, so screen readers hear an announcement every 3 s. Put the time outside the live region, or announce only on a connection state change.
4. `dashboard.html:255`: `closeDrawer()` restores focus to `lastFocus`, but `render()` may have replaced that card since, so `focus()` does nothing and focus drops to `body`. Re-find the card by `data-id`.
5. `dashboard.html:125`: a job whose `stage` is not one of the six known values appears in no column. Low risk because the orchestrator writes the board, but a "?" column or a count mismatch would show it.
6. `dashboard.html:214-216,224`: `refreshTabs()` can interleave with `closeDrawer()` or opening another job (it awaits fetches, then calls `show()` with `openJob` possibly null). The effect is only a hidden "No files yet." render. A token check on `openJob` after the awaits would remove it.

### XSS review of the new code

No injection found. The Backlog column escapes `title` and `text` with `esc()`. Chip classes, `title` attributes and `data-id` go through `esc()`. `esc` covers `& < > " '`, so no attribute breakout is possible. `encodeURI(board.repo)` appears only in double-quoted `href`s that start with `https://github.com/`. Markdown links are limited to `https?:` and escaped before the regex runs. `board.json` and `backlog.md` are local, orchestrator-written files anyway.

### Round 2 Verdict

- Total blocking: 0
- Total advisory: 6
- Files reviewed: .claude/skills/factory/SKILL.md, .claude/agents/*.md, factory/{README.md,backlog.md,board.json,dashboard.html}, AGENTS.md, .sw-factory/README.md, docs/SOFTWARE_FACTORY.md
- **Verdict:** APPROVED

---

## Round 3

Scope: only the changes made after the Round 2 approval. Static read of `factory/dashboard.html`, `factory/backlog.md` and `.claude/skills/factory/SKILL.md` step 7. No servers were started.

### Round 2 advisories re-checked

1. Resolved. `backlog.md:3` now says "a colon", which matches the parser `^([^:]+):` at `dashboard.html:135`. `inline()` now renders backticks in the Backlog column (`:123`).
2. Resolved. `SKILL.md:81` gates the merge on a person's instruction first. `SKILL.md:85` sets `merged` only after the merge succeeds, and keeps `approve` plus a note if the merge fails.
3. Resolved. `role=status` is on `#status` only (`:75`). The text is rewritten only when it changes (`:154`), and the clock is a separate span (`:155`).
4. Resolved. `closeDrawer` (`:256`) re-finds the card by `data-id` when the old node is detached.
5. Resolved. A job with an unknown stage is listed under Needs human (`:125-126`). The count in the column header matches what is rendered.
6. Left as is, as agreed (the `refreshTabs` race).

### New findings

**Blocking:** none.

**Advisory**

1. `dashboard.html:158`: the error branch assigns `#status` unconditionally every 3 s while the server is down. The success path guards against this (`:154`), but this one does not. Some screen readers re-announce on every rewrite. Apply the same `!==` guard. The clock also stays frozen at its last value during an outage, which is acceptable.
2. `dashboard.html:106`: an unknown-stage job in Needs human gets no `human` pulse (that class tests `=== "needs-human"` only), and nothing says its stage is unrecognised. Consider adding `j.stage` to the card or note for these jobs. Cosmetic.
3. `SKILL.md:85`: the `merged` change is left uncommitted in the working tree until "the next job's first record commit". If no next job follows, `main` stays dirty and the board shows `approve`. This is a documented trade-off, not a bug. Consider one line saying that `/factory approve` or the end of a run may commit it on a `chore/` branch.

### XSS check for `inline()` on backlog text

No injection found. `inline()` calls `esc()` first, so `& < > " '` are neutralised before the code, bold and link regexes add tags. The link pattern accepts only `https?:` URLs, and `[^)\s]+` cannot contain a raw quote. Quotes are already `&quot;` and `&#39;`, so the `href` cannot be broken out of. `javascript:` and `data:` URLs do not match. The `<strong>` and `.todo` wrappers hold only escaped text plus these generated tags. A `$1` or `$2` pattern in the replacement strings is not user-controlled. `backlog.md` is a local file written by the orchestrator, so the exposure is low anyway.

### Regression check

- `render()` focus restore (`:121,130`) is unchanged and works with the new `closeDrawer`. When the drawer is open, `activeElement` is inside the drawer, so `render()` does not steal focus.
- Status wording, the `aria-live` removal and the `role=status` placement cause no layout or logic regression. `#dot` and the error message paths still work.
- The `known` array is rebuilt on every column iteration (`:125`). This is trivial cost and not a bug.

### Round 3 Verdict

- Total blocking: 0
- Total advisory: 3
- Files reviewed: factory/dashboard.html, factory/backlog.md, .claude/skills/factory/SKILL.md (step 7)
- **Verdict:** APPROVED
