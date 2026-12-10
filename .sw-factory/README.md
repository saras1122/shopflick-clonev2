# `.sw-factory/`: Work Order execution records

This folder holds the execution records of the Software Factory execution method, which is installed as the `software-factory` skill in [`.claude/skills/software-factory/`](../.claude/skills/software-factory/SKILL.md). The process itself is described in [docs/SOFTWARE_FACTORY.md](../docs/SOFTWARE_FACTORY.md#software-factory-execution-method).

There is one sub-folder per Work Order. A Work Order is a GitHub issue, and `WO-<n>` uses the issue number:

| File | What it records |
|---|---|
| `checklist.md` | Every step of the execution. Each item ends `[x]` or `[SKIP]` with a reason, and each phase ends with a certification line |
| `context.md` | The Work Order, its requirements (PRD criteria), its blueprints (architecture docs, ADRs) and its delivery links |
| `implementation-plan.md` | The plan, written before any code changes |
| `review-log.md` | Review rounds written by an independent reviewer (a review subagent, or a person who did not write the change), each ending `APPROVED` or `CHANGES_REQUESTED`. Rounds are appended, never overwritten |

The folder is created by the skill's script and committed in the same PR as the change:

```bash
bash .claude/skills/software-factory/execution/scripts/init-wo-execution.sh \
  --work-order-number "WO-<issue>" --work-order-title "<title>" --work-order-id "github-issue-<issue>"
```

The method was adopted with [WO-49](WO-49/). Work before that (issues #1–#48) followed the earlier process recorded in each issue and PR. Those Work Orders have no folder here on purpose: writing checklists or review logs for them now would describe reviews that never happened.
