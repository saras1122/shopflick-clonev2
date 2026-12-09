// TC-PERF-01…03 (PRD §6 performance). Run against the Docker stack, not in CI:
//   docker compose up -d --build            (demo catalogue; add products to reach 1,000 if needed)
//   k6 run tools/perf/shop.js               (BASE_URL defaults to http://localhost:3000)
// Thresholds fail the run when a p95 target is missed. Analytics (TC-PERF-04) is enforced in CI by
// AnalyticsPerformanceTest; Lighthouse (TC-PERF-05) is manual (docs/RELEASE_READINESS.md).
import http from "k6/http";
import { check } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:3000";
const PASSWORD = "Password1";

export const options = {
  scenarios: {
    browse: { executor: "constant-vus", vus: 20, duration: "1m", exec: "browse" },
    cart: { executor: "constant-vus", vus: 10, duration: "1m", exec: "cart", startTime: "5s" },
    checkout: { executor: "per-vu-iterations", vus: 20, iterations: 3, exec: "checkout", startTime: "10s" },
  },
  thresholds: {
    "http_req_duration{scenario:browse}": ["p(95)<200"],
    "http_req_duration{scenario:cart}": ["p(95)<200"],
    "http_req_duration{scenario:checkout}": ["p(95)<500"],
    // Only expected 409s (sold out, cart line exists) may fail.
    "http_req_failed{expected:no}": ["rate==0"],
  },
};

const json = { "Content-Type": "application/json" };

function csrf(jar) {
  http.get(`${BASE}/api/auth/csrf`, { tags: { expected: "no" } });
  return jar.cookiesForURL(BASE)["XSRF-TOKEN"][0];
}

function send(method, path, body, expected = [200, 201, 204]) {
  const jar = http.cookieJar();
  const token = method === "GET" ? undefined : csrf(jar);
  const res = http.request(method, `${BASE}${path}`, body === undefined ? null : JSON.stringify(body), {
    headers: token ? { ...json, "X-XSRF-TOKEN": token } : json,
    responseCallback: http.expectedStatuses(...expected),
    tags: { expected: expected.includes(409) ? "maybe" : "no" },
  });
  check(res, { [`${method} ${path.split("?")[0]} ok`]: (r) => expected.includes(r.status) });
  return res;
}

function signUpAndIn() {
  const email = `k6-${__VU}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  send("POST", "/api/auth/register", { name: "Load Shopper", email, password: PASSWORD, confirmPassword: PASSWORD });
  send("POST", "/api/auth/login", { email, password: PASSWORD });
  return email;
}

function someProduct() {
  const items = send("GET", "/api/products?size=48&sort=newest").json("items");
  const inStock = items.filter((p) => p.stock > 0);
  return inStock[Math.floor(Math.random() * inStock.length)];
}

export function browse() {
  const product = someProduct();
  send("GET", `/api/products/${product.id}`);
  send("GET", `/api/products/${product.id}/recommendations`);
  send("GET", "/api/products?q=boat&size=24");
  send("GET", "/api/categories");
}

let signedIn = false;
export function cart() {
  if (!signedIn) {
    signUpAndIn();
    signedIn = true;
  }
  const product = someProduct();
  const added = send("POST", "/api/cart/items", { productId: product.id }, [201, 409]);
  send("GET", "/api/cart");
  if (added.status === 201) {
    const line = added.json("items").find((l) => l.product.id === product.id);
    send("PATCH", `/api/cart/items/${line.id}`, { quantity: 1 });
    send("DELETE", `/api/cart/items/${line.id}`);
  }
}

export function checkout() {
  const email = signUpAndIn();
  send("POST", "/api/cart/items", { productId: someProduct().id }, [201, 409]);
  send("GET", "/api/checkout/preview", undefined, [200, 409]);
  send("POST", "/api/orders", {
    shipping: { fullName: "Load Shopper", email, mobile: "0987654321", address: "12 MG Road", pincode: "110001", city: "Pune" },
  }, [201, 409]);
}
