VERDICT: PASS

# Security review: 063-price-stock-filters, round 1

Reviewer: security (independent of the builder). Inputs: `spec.md`, `build.md`, GOVERNING_PRINCIPLES §2–§3, and `git diff chore/57-factory-loop...factory/063-price-stock-filters` (the PR base is `chore/57-factory-loop`, not `main`). I also read `CatalogService.java`, `ProductQuery.java`, `ProductSummaryDto.java`, `GlobalExceptionHandler.java` and the matchers in `SecurityConfig.java` in full where the diff was not enough.

## Checklist

| Check | Result |
|---|---|
| New `/api` routes authenticated unless public | No new route. Only C2 `GET /api/products` gains query params. It was already on the GET permit list (`SecurityConfig.java:90`), and the spec says it is public. `SecurityConfig` is not in the diff. `/api/admin/**` stays `hasRole("ADMIN")` (`SecurityConfig.java:94`). |
| Ownership / 404 for someone else's resource | N/A. This is a public catalogue read with no per-user data. The archived filter still applies (`cb.isFalse(archived)`) and is AND-ed with the new predicates. TC-CAT-29 proves archived products stay hidden while the filters are on. |
| Mass assignment | N/A. There is no request body. The three new query params are filter bounds and are never written anywhere. No price, stock, role or status is trusted from the client (GP 2.1). |
| Input validation | `minPrice`/`maxPrice` are `BigDecimal` with `@DecimalMin("0")` and `@Digits(integer = 10, fraction = 2)` (`CatalogController.java:44-45`). `inStock` is a `String` with `@Pattern("(true|false)?")` (`CatalogController.java:46-48`), so `yes`/`1`/`TRUE` give 400 instead of Spring's lenient boolean conversion. min > max goes through `ApiException.invalid("maxPrice", …)` (`CatalogService.java:65-67`), and `compareTo` compares by value, not scale. Non-numeric values and `NaN` go through `handleTypeMismatch`, which returns a fixed "has an invalid value" message and does not echo the parse exception (`GlobalExceptionHandler.java:134-139`). |
| SQL/JPQL injection, LIKE escaping | Predicates are built with JPA Criteria (`cb.greaterThanOrEqualTo`, `cb.lessThanOrEqualTo`, `cb.greaterThan`), so the values are bound parameters (`CatalogService.java:168-176`). There is no string-built query. The existing `q` LIKE escaping (`LikeEscaper`) is unchanged. |
| CSRF | No state-changing endpoint was added or changed. The CSRF configuration is untouched. |
| Secrets / credentials / entities in responses or logs | None added. The response is still `PageResponse<ProductSummaryDto>` (a DTO record). `stock`/`inStock` were already public in `ProductSummaryDto`, so the `inStock` filter discloses nothing new. No new logging. |
| Stock and money transactional | N/A. The change is read-only. Money is compared as `BigDecimal` from end to end (GP 2.4), and the frontend keeps bounds as decimal strings and compares them in paise through `BigInt`. |
| Tests for 401/403/404 | The endpoint is public and holds no user data, so there is no 401/403/404 case (spec §API). TC-CAT-29 covers guest and signed-in access (both 200). Validation failures are covered for every new param (TC-CAT-28, 12 cases + min > max). |
| Frontend | No `dangerouslySetInnerHTML`. URL values are checked against `^\d{1,10}(\.\d{1,2})?$` in `readBrowse` before they reach the API, and are written with `URLSearchParams.set`. The range label is rendered as React text through `formatINR`. |

## Findings

1. [advisory] `backend/src/main/java/com/shopflick/catalog/CatalogController.java:44-45`: Spring binds `BigDecimal` with `new BigDecimal(text)`, so the server also accepts scientific notation (`minPrice=5E+2`, `maxPrice=1E+9`) and a leading `+`, which `@Digits` lets through when the value fits. Extreme exponents (`1E+999999999`, `1E-999999999`) are rejected cheaply by `@Digits`, or as a type mismatch on exponent overflow. In every case the result is a correct 200 or a 400, never a 500, and there is no DoS path. This is a contract inconsistency, not a vulnerability: the frontend regex never sends these forms. Fix, if wanted: add `@Pattern`-style text validation by binding the bounds as `String` with `^\d{1,10}(\.\d{1,2})?$` and parsing in the controller, or note in API_SPEC C2 that exponent forms are accepted. Not required for merge.

2. [advisory] `backend/src/test/java/com/shopflick/catalog/CatalogIntegrationTest.java` (TC-CAT-28): there is no case for an exponent value or a very long digit string (for example `minPrice=1E+999999999`) to pin the "never a 500" risk in spec §Risks. Fix: add one or two rows to the `@CsvSource` that expect `400` with `field = minPrice`. Not required for merge.

No blocking findings.
