# `.sw-factory/`: Work Order execution records (archive)

> **Retired.** Since #57, every job runs through the [`/factory` loop](../factory/README.md), with records in `factory/jobs/<job-id>/`. The `software-factory` skill was removed, and its script no longer exists. This folder is kept unchanged as the history of WO-1 to WO-57. Do not add new folders here.

This folder holds the execution records of the Software Factory execution method (the 8090 `software-factory` skill, removed in #57). The process was described in [docs/SOFTWARE_FACTORY.md](../docs/SOFTWARE_FACTORY.md#retired-the-software-factory-execution-method).

There is one sub-folder per Work Order. A Work Order is a GitHub issue, and `WO-<n>` uses the issue number:

| File | What it records |
|---|---|
| `checklist.md` | Every step of the execution. Each item ends `[x]` or `[SKIP]` with a reason, and each phase ends with a certification line |
| `context.md` | The Work Order, its requirements (PRD criteria), its blueprints (architecture docs, ADRs) and its delivery links |
| `implementation-plan.md` | The plan, written before any code changes |
| `review-log.md` | Review rounds written by an independent reviewer (a review subagent, or a person who did not write the change), each ending `APPROVED` or `CHANGES_REQUESTED`. Rounds are appended, never overwritten A retrospective record has no rounds, only a note and the verdict `NOT REVIEWED (retrospective record)` |

Each folder was created by the skill's `init-wo-execution.sh` script and committed in the same PR as the change.

The method was adopted with [WO-49](WO-49/). The 20 Work Orders resolved before that also have folders here, added by [WO-53](WO-53/) as **retrospective records**: [WO-1](WO-1/) to [WO-10](WO-10/), [WO-15](WO-15/), [WO-31](WO-31/), [WO-33](WO-33/), [WO-35](WO-35/), [WO-37](WO-37/), [WO-39](WO-39/), [WO-41](WO-41/), [WO-43](WO-43/), [WO-45](WO-45/), [WO-47](WO-47/). Each one:
- starts every file with a "Retrospective record" banner;
- was built by a script from the GitHub issue, its comments and the PR;
- copies the plan word for word as it was written at the time;
- ticks a checklist item only when GitHub shows the evidence, and marks the rest `[SKIP]` with the reason;
- has no review round. These Work Orders had no independent review, so each `review-log.md` says so and ends with the verdict **NOT REVIEWED (retrospective record)**.
