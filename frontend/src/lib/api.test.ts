import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { ApiError, api, isApiError, readCookie } from "./api";

const problem = (status: number, body: object) =>
  HttpResponse.json(body, { status, headers: { "Content-Type": "application/problem+json" } });

describe("api", () => {
  it("returns parsed JSON for a successful GET", async () => {
    server.use(http.get("*/api/things", () => HttpResponse.json([{ id: 1 }])));
    await expect(api.get("/things")).resolves.toEqual([{ id: 1 }]);
  });

  it("returns undefined for 204", async () => {
    server.use(http.delete("*/api/things/1", () => new HttpResponse(null, { status: 204 })));
    document.cookie = "XSRF-TOKEN=t1; path=/";
    await expect(api.delete("/things/1")).resolves.toBeUndefined();
  });

  it("turns problem JSON into an ApiError", async () => {
    server.use(
      http.post("*/api/orders", () =>
        problem(400, {
          status: 400,
          code: "VALIDATION_FAILED",
          detail: "Some fields are not valid.",
          requestId: "rid-1",
          errors: [{ field: "pincode", message: "must be 6 digits" }],
        }),
      ),
    );
    document.cookie = "XSRF-TOKEN=t1; path=/";
    const error = await api.post("/orders", {}).catch((e: unknown) => e);
    expect(isApiError(error)).toBe(true);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(400);
    expect(apiError.code).toBe("VALIDATION_FAILED");
    expect(apiError.detail).toBe("Some fields are not valid.");
    expect(apiError.requestId).toBe("rid-1");
    expect(apiError.errors).toEqual([{ field: "pincode", message: "must be 6 digits" }]);
  });

  it("uses a generic message when the error body is not JSON", async () => {
    server.use(http.get("*/api/broken", () => new HttpResponse("<html>", { status: 502, headers: { "Content-Type": "text/html" } })));
    const error = (await api.get("/broken").catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(502);
    expect(error.code).toBe("INTERNAL_ERROR");
    expect(error.detail).toBe("Something went wrong. Please try again.");
  });

  it("uses a generic message when a JSON error body cannot be parsed", async () => {
    server.use(http.get("*/api/half", () => new HttpResponse("{", { status: 500, headers: { "Content-Type": "application/json" } })));
    const error = (await api.get("/half").catch((e: unknown) => e)) as ApiError;
    expect(error.detail).toBe("Something went wrong. Please try again.");
  });

  it("sends the CSRF cookie value in the header on unsafe requests", async () => {
    let header: string | null = null;
    server.use(
      http.put("*/api/cart/1", ({ request }) => {
        header = request.headers.get("X-XSRF-TOKEN");
        return HttpResponse.json({ ok: true });
      }),
    );
    document.cookie = "XSRF-TOKEN=abc; path=/";
    await api.put("/cart/1", { quantity: 2 });
    expect(header).toBe("abc");
  });

  it("does not send the CSRF header on GET", async () => {
    let header: string | null = "unset";
    server.use(
      http.get("*/api/products", ({ request }) => {
        header = request.headers.get("X-XSRF-TOKEN");
        return HttpResponse.json([]);
      }),
    );
    document.cookie = "XSRF-TOKEN=abc; path=/";
    await api.get("/products");
    expect(header).toBeNull();
  });

  it("fetches a CSRF token first when the cookie is missing", async () => {
    let header: string | null = null;
    server.use(
      http.post("*/api/auth/login", ({ request }) => {
        header = request.headers.get("X-XSRF-TOKEN");
        return HttpResponse.json({ id: 1 });
      }),
    );
    await api.post("/auth/login", { email: "a@b.c" });
    expect(header).toBe("fresh-token");
    expect(readCookie("XSRF-TOKEN")).toBe("fresh-token");
  });

  it("retries an unsafe request once with a fresh token after 403", async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.patch("*/api/orders/1", ({ request }) => {
        seen.push(request.headers.get("X-XSRF-TOKEN"));
        return seen.length === 1
          ? HttpResponse.json({ code: "FORBIDDEN" }, { status: 403, headers: { "X-Csrf-Rejected": "true" } })
          : HttpResponse.json({ ok: true });
      }),
    );
    document.cookie = "XSRF-TOKEN=stale; path=/";
    await expect(api.patch("/orders/1", { status: "CANCELLED" })).resolves.toEqual({ ok: true });
    expect(seen).toEqual(["stale", "fresh-token"]);
  });

  it("does not resend a 403 that is not a CSRF refusal (#33)", async () => {
    let calls = 0;
    server.use(
      http.post("*/api/admin/images", () => {
        calls += 1;
        return problem(403, { code: "FORBIDDEN", detail: "You do not have access to this resource." });
      }),
    );
    document.cookie = "XSRF-TOKEN=abc; path=/";
    const error = (await api.post("/admin/images", { big: "upload" }).catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(403);
    expect(calls).toBe(1);
  });

  it("reports an unreachable server as NETWORK_ERROR", async () => {
    server.use(http.get("*/api/down", () => HttpResponse.error()));
    const error = (await api.get("/down").catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(0);
    expect(error.code).toBe("NETWORK_ERROR");
  });

  it("sends FormData without a JSON content type", async () => {
    let contentType: string | null = null;
    server.use(
      http.post("*/api/admin/images", ({ request }) => {
        contentType = request.headers.get("Content-Type");
        return HttpResponse.json({ id: "img" }, { status: 201 });
      }),
    );
    document.cookie = "XSRF-TOKEN=abc; path=/";
    const form = new FormData();
    form.append("file", new Blob(["x"], { type: "image/png" }), "x.png");
    await api.post("admin/images", form);
    expect(contentType).toMatch(/^multipart\/form-data/);
  });
});
