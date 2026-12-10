# Contributing to ShopFlick v2

All work, by people or AI agents, goes through the software factory. In short:

1. **Open an issue** from a template (feature, bug or chore). Features reference a PRD section.
2. **Write the plan** in `.sw-factory/WO-<issue>/implementation-plan.md` (created by the `software-factory` skill), with a summary in the issue: API, data, UI, tests, risks, out of scope. Answer the six risk questions. Wait for approval.
3. **Branch** `<type>/<issue>-<slug>`, write the code and tests, tick `checklist.md` as you go, and run `./mvnw verify` and `npm run check`.
4. **Open a PR** with `Closes #<issue>`, and complete the template checklist.
5. **CI must be green, and the review must be independent.** Someone other than the author (a person, or a separate review subagent) records the verdict in `review-log.md`. Once it is `APPROVED`, a person decides the merge, or an agent merges if a person has told it to ([Principles 6.5](docs/GOVERNING_PRINCIPLES.md#6-rules-for-ai-agents)). PRs are squash-merged.

Read these first:

- [docs/SOFTWARE_FACTORY.md](docs/SOFTWARE_FACTORY.md): the full process
- [.sw-factory/README.md](.sw-factory/README.md): the Work Order execution records
- [docs/GOVERNING_PRINCIPLES.md](docs/GOVERNING_PRINCIPLES.md): the rules every PR is checked against
- [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md): running and testing locally
- [AGENTS.md](AGENTS.md): where code goes, and the hard rules

Security problems: do not open a public issue. Contact the repository owner directly.
