# ShopFlick v2: Test Strategy

This document defines how v2 is tested: the levels, the tools, where tests live, how they are named, what data they use, and the gates CI enforces. Individual cases are in [TEST_CASES.md](TEST_CASES.md).

## 1. Goals

1. **Prove parity.** Every Keep/Fix/Complete/Replace/New row in the [parity matrix](FEATURE_PARITY_MATRIX.md) is backed by at least one passing test. The Phase 9 parity sweep links the test IDs.
2. **Prove the v1 defects stay fixed.** Each v1 defect (global cart wipe, stock never reaching 0, open admin APIs and the rest) has a named regression test that would fail on v1's behaviour.
3. **Make CI the gate.** No merge without green tests and coverage ([Principles §4](GOVERNING_PRINCIPLES.md#4-quality-gates)).

## 2. Test pyramid

```text
                 ┌─────────────┐   E2E (Playwright) ~40 specs: user journeys, 360 & 1280 px, axe
                 ├─────────────┤
             ┌───┴─────────────┴───┐   Frontend component (Vitest + RTL + MSW) ~120
             ├─────────────────────┤
        ┌────┴─────────────────────┴────┐   Backend web/integration (MockMvcTester + H2) ~180
        ├───────────────────────────────┤
   ┌────┴───────────────────────────────┴────┐   Unit (JUnit + Mockito; Vitest for lib/) ~200
   └─────────────────────────────────────────┘
```

Counts are planning estimates. The authoritative list of cases is in [TEST_CASES.md](TEST_CASES.md).

## 3. Backend

| Kind | What | How | Location / naming |
|---|---|---|---|
| **Unit** | Pure policies (`PricingPolicy`, `OrderStatusPolicy`, `DeliveryEstimator`, `BucketFiller`, `OrderNumberGenerator`, `ImageTypeSniffer`, `LikeEscaper`), services with mocked repositories | JUnit Jupiter 6, Mockito, AssertJ, a fixed `Clock`. Parameterised tests for tables (all 25 status pairs × 2 actors) | `src/test/java/com/shopflick/<feature>/<Class>Test.java`; methods `should<Result>_when<Condition>()` |
| **Web / integration** | Each endpoint end to end: security → controller → service → H2 (real Flyway schema) | `@SpringBootTest` + `@AutoConfigureMockMvc` via `support/IntegrationTest`; `MockMvcTester`; helpers `signUp()`, `sessionCookieFor(user)`, `csrf()`; tables truncated before each test except `flyway_schema_history` and `categories` | `<Feature>ControllerIT.java`; failsafe plugin runs `*IT` |
| **Authorization matrix** | Every route × {guest, shopper, admin} → expected status | One parameterised test generated from the `RequestMappingHandlerMapping` list, with an explicit expectations table; fails when a new route is added without an expectation | `security/AuthorizationMatrixIT.java` |
| **Concurrency** | Races: checkout ×2, last unit, cart add ×2, sign-up ×2, admin status ×2 | `ExecutorService` + `CountDownLatch` against the real H2 database; assertions on the final DB state | `*ConcurrencyIT.java` |
| **Architecture** | Layering, no entities in controllers or DTOs, no repository use outside services, no `java.util.Date`, no field injection | ArchUnit 1.5 | `ArchitectureTest.java` |
| **Migration** | Migrations apply from empty; Hibernate validates; constraints exist | Context load test + `information_schema` queries | `MigrationIT.java` |
| **Contract** | OpenAPI matches [API_SPEC.md](API_SPEC.md) paths | Test fetches `/v3/api-docs`, compares the path + method set with a checked-in `api-paths.txt` | `OpenApiContractIT.java` |

Coverage: JaCoCo `check` in `verify`. Line coverage ≥ 80 % for the bundle, ≥ 90 % for classes matching `*Service`. Excluded: `ShopflickApplication`, config `record`s, the dev-only seeders.

## 4. Frontend

| Kind | What | How | Location |
|---|---|---|---|
| **Unit** | `lib/` (`formatINR`, `formatDate`, `api.ts` problem parsing, `safeNext`, query-key factory, Zod schemas) | Vitest | `src/lib/*.test.ts` |
| **Component** | Every component with behaviour: loading / empty / error states, form validation and server-error mapping, a11y roles | Vitest + React Testing Library + `@testing-library/user-event`; API mocked with **MSW** handlers in `src/test/handlers.ts`; `next/navigation` mocked from `src/test/navigation.ts` | Next to the component: `Thing.test.tsx` |
| **Hooks** | Mutation invalidation (add-to-cart refreshes `cart` and badge; logout clears cache) | `renderHook` + QueryClient spy | `src/lib/queries.test.tsx` |

Coverage: Vitest V8 coverage, ≥ 70 % lines for `src/lib/**` and `src/components/**`.

## 5. End-to-end

| Item | Decision |
|---|---|
| Tool | Playwright 1.65 (`frontend/e2e/`) |
| Target | `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up` (profile `e2e`: in-memory-like fresh volume, seed demo catalogue, `CapturingMailGateway` readable at `/api/test/mail` **only in the e2e profile**) |
| Browsers | Chromium on every PR. Chromium + WebKit + Firefox for release candidates |
| Viewports | `mobile` project 360 × 800, `desktop` project 1280 × 800 |
| Data | Each spec signs up its own unique user (`e2e+<uuid>@example.test`). The admin comes from the bootstrap env vars. No spec depends on another |
| Accessibility | `@axe-core/playwright` on each page visited by the journey specs; fail on serious/critical |
| Flakiness | No `waitForTimeout`. Use web-first assertions. Retries = 1 in CI, and a retried pass is reported as flaky in the job summary |

## 6. Non-functional testing (Phase 9)

| Area | Method | Target |
|---|---|---|
| Performance | k6 scenarios (browse, search, cart, checkout, analytics) against Docker with 1k products / 10k orders | PRD §6 (p95) |
| Front-end performance | Lighthouse CI on `/` and `/product/[id]` | LCP < 2.5 s (simulated fast 4G), CLS < 0.1 |
| Security | Authorization matrix; ASVS L1 checklist; dependency scanning; CodeQL; header check | 0 high findings open |
| Accessibility | axe + manual keyboard + NVDA on the key flows | WCAG 2.2 AA |
| Resilience | Kill the backend during checkout → no partial order; restart → data intact | Consistent DB state |

## 7. Test data

| Need | Source |
|---|---|
| Categories | Migration V2 (always present) |
| Products | Builders in tests (`aProduct().withStock(1).build()`); demo seed only in dev/e2e |
| Users | `IntegrationTest.signUp(...)` / `adminUser()` |
| Time | `MutableClock` bean in tests (`clock.set("2026-12-09T18:29:00Z")`) for IST bucket edges and token expiry |
| Mail | `CapturingMailGateway` (test and e2e profiles) |
| Images | Tiny valid JPEG/PNG/WebP fixtures + a fake `.jpg` (text file) in `src/test/resources/images/` |

## 8. CI mapping

| Job | Runs | Blocks merge |
|---|---|---|
| `backend` | `./mvnw -B verify` (unit, IT, ArchUnit, JaCoCo) | Yes (Phase 1) |
| `frontend` | `npm ci`, `lint`, `typecheck`, `test --coverage`, `build` | Yes (Phase 1) |
| `e2e` | Build images, `compose up`, Playwright (Chromium, 2 viewports), upload the HTML report | Yes (from Phase 3) |
| `docker` | Build both images | Yes (Phase 1) |
| `security` | CodeQL, dependency audit | Advisory until Phase 9, then required |

## 9. Writing a test for a bug

1. Reproduce the bug at the lowest level that shows it.
2. Commit the failing test first, or show it failing in the PR description.
3. Fix the code. Do not change the test's expectation unless the expectation was wrong, and say so in the PR.
4. Add the case to [TEST_CASES.md](TEST_CASES.md) with the issue number.
