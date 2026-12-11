# factory/

The ShopFlick software factory. One Claude Code skill, [`/factory`](../.claude/skills/factory/SKILL.md), turns the session that runs it into the **orchestrator**. It drives each feature through a loop of subagents ([`.claude/agents/`](../.claude/agents/)):

```
feature → spec-writer → builder ⇄ [security · ux · ui · code reviews + CI] → approver → merge | needs-human
```

| File | What it is |
|---|---|
| `board.json` | Durable state of every job. Only the orchestrator writes it |
| `dashboard.html` | Live board: `cd factory && python -m http.server 8765`, then open <http://localhost:8765/dashboard.html> |
| `backlog.md` | Queue for `/factory next` |
| `jobs/<job-id>/` | One folder per job: `spec.md`, `build.md`, `round-N/review-{security,ux,ui,code}.md` + `ci.md`, `decision.md` |

Commands: `/factory <feature>`, `/factory next`, `/factory approve <job-id>`, `/factory rework <job-id> <note>`.

Rules: agents read files, not the conversation, and write only their own file. Reviews start with `VERDICT: PASS|CHANGES`, and `decision.md` starts with `APPROVE|ESCALATE`. A round is finished only when all four reviews and CI are in. There are at most 2 rounds, then the approver escalates. The builder commits on `factory/<job-id>`, and a merge is a squash-merged PR with green CI.
