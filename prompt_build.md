# Build prompt

```
React, nextjs spring boot-v4
Java v21
H2 database
Docker

u have to create this from shopflick project that is in local disk e and github is https://github.com/saras1122/ShopFlick.git
you have to follow software factory to implement it
Take care of every aspect of the system, and improve any part of the existing design that you find inefficient or poorly optimized.
Build the new system in the current workspace, which already contains the Markdown documentation of the existing system.
As part of the software factory, follow a pull-request workflow: open GitHub issues for the work, deliver each change through a pull request, and create the repository shopflick-clonev2.

I want to rebuild the same application using a different technology stack while preserving all existing features and behaviour.

Follow these steps:

Analyse the existing frontend, backend, database, APIs and business logic.

Create documentation covering the existing application's architecture, features, API contracts and database schema.

Identify all functionality that must be replicated.

Analyse the new technology stack and decide how each existing component should be reimplemented.

Create a detailed IMPLEMENTATION_PLAN.md with:

Development phases

Features to implement in each phase

Frontend and backend tasks

Database migration/design tasks

Dependencies between tasks

Testing requirements

Acceptance criteria for each feature

Create a TASK_TRACKER.md to track pending, in-progress and completed tasks.

Important rules:

Do not start implementation yet.

Do not skip existing features.

Do not make assumptions when source code is unclear; document uncertainties.

Review all generated documentation for completeness.

Wait for my approval before writing code.

also create implementation plans prd readme etx all md files that requires
developer guide how new system runs etc files test cases like unit testcase docs etc

Review :
- Every issue and PR must be reviewed independently before merge. The agent that wrote the
  change must never review its own work; use a separate, fresh reviewer agent (or a person
  who did not write it).
- The reviewer checks the change against the issue's acceptance criteria, its plan, the PRD,
  the governing principles and the design docs, and runs its own checks (tests, links, facts).
- Each review is recorded as a new round in a review log for that issue (append-only, never
  edit old rounds): numbered findings marked blocking or advisory, and a verdict of
  APPROVED or CHANGES_REQUESTED.
- On CHANGES_REQUESTED: fix every blocking finding, push, let CI run, then a NEW reviewer
  does the next round. Repeat until APPROVED. If a finding needs a product decision,
  stop and ask me instead of looping.
- Any change made after approval gets its own review round.
- Merge only when CI is green AND the latest verdict is APPROVED.
```
