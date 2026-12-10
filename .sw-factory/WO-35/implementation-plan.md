<!--lint disable no-undefined-references strong-marker-->

# Implementation Plan: WO-35

**Work Order:** WO-35 — fix(home): duplicate React key in testimonials

> **Retrospective record.** Reconstructed on 2026-12-10 by a script from GitHub issue #35 and PR #36. This Work Order was delivered on 2026-12-10 under the earlier process, before the Software Factory execution method was adopted ([WO-49](../WO-49/)). It records only what the GitHub history shows.

The plan below is copied word for word from the issue and its plan comments, with headings moved down two levels (three inside comments). It predates the method's plan template, so it is not restructured into that template. Links inside the copied text are kept as written; relative ones were written for `docs/` and may not resolve from this folder.

## Issue #35 as written

Console error on the home page: `Encountered two children with the same key`. `Testimonials` keys paragraphs by their first 40 characters, and both placeholder paragraphs start the same. Plan: key by position (the list is static copy from `content/marketing.ts`) and add a test that renders two paragraphs with the same opening without a key warning.
