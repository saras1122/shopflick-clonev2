<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-31

**Work Order:** WO-31 — chore: turn off Dependabot and GHCR image publishing

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #31 and PR #32. This Work Order was delivered on 2026-12-09 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #31 as written

Owner request (2026-12-10): turn off Dependabot. Plan: delete `.github/dependabot.yml` (version-update PRs stop), and update DEVELOPER_GUIDE and RELEASE_READINESS, which list it as a control. CodeQL and `npm audit` stay. The 8 open Dependabot PRs (#23–#30) are already closed.

## Plan comments on issue #31

### Comment by saras1122 on 2026-12-09

Plan update (owner request, 2026-12-10): also stop publishing Docker images to GHCR. Delete `.github/workflows/release.yml`, drop the GHCR mentions from DEVELOPER_GUIDE, RELEASE_READINESS and the v2.0.0 release notes, and delete the two packages already pushed (backend and frontend: 2.0.0, 2.0.0-rc.1, latest). Releases stay as git tags; `docker compose up --build` builds from source as before.
