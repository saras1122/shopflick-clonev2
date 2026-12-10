// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, proxy, SESSION_COOKIE } from "./proxy";

describe("proxy route guard", () => {
  it("sends visitors without a session cookie to /login with next", () => {
    const response = proxy(new NextRequest("http://localhost:3000/history/all?tab=past"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/history/all?tab=past");
  });

  it("lets requests with the cookie through", () => {
    const request = new NextRequest("http://localhost:3000/cart", { headers: { cookie: `${SESSION_COOKIE}=abc` } });
    expect(proxy(request).headers.get("x-middleware-next")).toBe("1");
  });

  it("guards the shopper and admin paths only", () => {
    expect(config.matcher).toEqual(["/cart", "/wishlist", "/booking", "/history/:path*", "/admin-panel/:path*"]);
  });

  // TC-WSH-17 (F13-AC12)
  it("sends cookie-less requests for /wishlist to /login?next=/wishlist", () => {
    const response = proxy(new NextRequest("http://localhost:3000/wishlist"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/wishlist");
  });
});
