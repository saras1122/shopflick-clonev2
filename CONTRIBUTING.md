# Contributing to ShopFlick v2

All work, by people or AI agents, goes through the software factory. In short:

Run **`/factory <feature>`** (or add a line to [factory/backlog.md](factory/backlog.md) and run `/factory next`) in Claude Code. The loop does the rest:

1. **Issue.** A GitHub issue is opened for the job.
2. **Spec.** The spec-writer writes `factory/jobs/<job-id>/spec.md` (acceptance criteria, API, data, UI, tests, risks), and it is posted on the issue as the plan.
3. **Build.** The builder implements it on `factory/<job-id>`, with tests, and writes `build.md`. A draft PR with `Closes #<issue>` starts CI.
4. **Review.** Security, UX, UI and code reviewers run in parallel and each writes `round-N/review-*.md` (`VERDICT: PASS|CHANGES`). Any CHANGES or red CI resumes the builder, for at most 2 rounds.
5. **Approve.** The approver writes `decision.md`. `APPROVE` → squash merge with green CI. `ESCALATE` → `needs-human`, until a person runs `/factory approve <job-id>` or `/factory rework <job-id> <note>`.

Watch it live: `cd factory && python -m http.server 8765`, then open <http://localhost:8765/dashboard.html>.

Read these first:

- [docs/SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md): the full process
- [factory/README.md](factory/README.md): the factory loop, board and job records
- [.sw-factory/README.md](.sw-factory/README.md): archive of records from before the loop
- [docs/GOVERNING_PRINCIPLES.md](docs/GOVERNING_PRINCIPLES.md): the rules every PR is checked against
- [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md): running and testing locally
- [AGENTS.md](AGENTS.md): where code goes, and the hard rules

Security problems: do not open a public issue. Contact the repository owner directly.
