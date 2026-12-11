VERDICT: CHANGES

CI run 48733395945 on head dad4f5c (PR #67): backend failed; frontend, e2e, docker and GitGuardian pass.
https://github.com/saras1122/shopflick-clonev2/actions/runs/48733395945

Failing job: backend (./mvnw -B verify). Tests run: 348, Failures: 1.

```
[ERROR] Tests run: 5, Failures: 1, Errors: 0, Skipped: 0, Time elapsed: 1.525 s <<< FAILURE! -- in com.shopflick.config.SecurityMatrixIntegrationTest
[ERROR] com.shopflick.config.SecurityMatrixIntegrationTest.everyRouteIsClassified -- Time elapsed: 0.013 s <<< FAILURE!
java.lang.AssertionError: 

Expecting actual:
  ["GET /api/products/1",
    "GET /api/admin/analytics/sales",
    "GET /api/admin/products/1",
    "GET /api/orders/1",
    "POST /api/auth/password-reset/request",
    "GET /api/admin/users",
    "POST /api/orders/1/buy-again",
    "POST /api/auth/register",
    "GET /api/admin/orders/1",
    "POST /api/auth/login",
    "PATCH /api/admin/orders/1/status",
    "GET /api/cart",
    "GET /api/admin/analytics/categories",
    "POST /api/orders",
    "POST /api/admin/products",
    "GET /api/admin/analytics/revenue",
    "POST /api/admin/products/1/archive",
    "GET /api/checkout/preview",
    "POST /api/cart/items",
    "GET /api/categories",
    "GET /api/orders",
[ERROR] Failures: 
[ERROR]   SecurityMatrixIntegrationTest.everyRouteIsClassified:100 
Expecting actual:
  ["GET /api/products/1",
    "GET /api/admin/analytics/sales",
    "GET /api/admin/products/1",
```
