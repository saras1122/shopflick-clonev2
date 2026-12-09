<!-- Title: Conventional Commit, e.g. "feat(cart): reject quantity above stock" -->

Closes #

## What changed
<!-- One paragraph: the behaviour that is new or different. -->

## Acceptance criteria
<!-- Copy the PRD IDs from the issue and tick what this PR delivers. -->
- [ ] F?-AC?

## Parity
<!-- Parity matrix rows (P-xx) this PR delivers, or "none". -->

## How it was tested
<!-- Test case IDs from docs/TEST_CASES.md (and the Impl column updated), plus anything checked by hand. -->

## Plan
- [ ] The change follows the plan in the issue, or the issue's plan was updated first

## Definition of Done ([principles §7](../blob/main/docs/GOVERNING_PRINCIPLES.md#7-definition-of-done))
- [ ] Tests cover the new behaviour, including 401/403/404 for new endpoints and the risks named in the plan
- [ ] `./mvnw verify`, `npm run check` and `npm run build` pass locally; CI is green
- [ ] No business rule in the frontend; no entity returned from a controller; DTOs whitelist fields
- [ ] No secrets, password hashes, tokens or debug leftovers; no `TODO` without an issue
- [ ] UI follows docs/UI_DESIGN.md (loading, empty and error states; keyboard; contrast); screenshots at 360 px and 1280 px attached
- [ ] API_SPEC.md / OpenAPI, DEVELOPER_GUIDE and other docs updated if behaviour or setup changed
- [ ] docs/TASK_TRACKER.md updated
- [ ] New dependencies (if any) are justified above
