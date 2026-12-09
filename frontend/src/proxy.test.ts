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
    expect(config.matcher).toEqual(["/cart", "/booking", "/history/:path*", "/admin-panel/:path*"]);
  });
});
