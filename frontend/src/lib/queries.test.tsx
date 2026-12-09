import { waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { renderHookWithClient } from "@/test/utils";
import { queryKeys, useLogin, useLogout, useSession } from "./queries";

const user = { id: 1, name: "Asha", email: "asha@example.com", role: "GENERAL", createdAt: "2026-12-09T10:00:00Z" };

describe("session hooks", () => {
  it("useSession returns the user", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json(user)));
    const { result } = renderHookWithClient(() => useSession());
    await waitFor(() => expect(result.current.data).toEqual(user));
  });

  it("useSession treats 401 as signed out", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json({ code: "UNAUTHENTICATED" }, { status: 401 })));
    const { result } = renderHookWithClient(() => useSession());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("useSession reports server errors", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 })));
    const { result } = renderHookWithClient(() => useSession());
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it("useLogin drops the previous user's cache and stores the new session", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(user)));
    document.cookie = "XSRF-TOKEN=t; path=/";
    const { result, client } = renderHookWithClient(() => useLogin());
    client.setQueryData(["orders"], ["previous user's order"]);
    result.current.mutate({ email: "asha@example.com", password: "Password1" });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(["orders"])).toBeUndefined();
    expect(client.getQueryData(queryKeys.session)).toEqual(user);
  });

  it("useLogout clears everything and marks the session signed out", async () => {
    server.use(http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })));
    document.cookie = "XSRF-TOKEN=t; path=/";
    const { result, client } = renderHookWithClient(() => useLogout());
    client.setQueryData(queryKeys.session, user);
    client.setQueryData(["cart"], ["item"]);
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(["cart"])).toBeUndefined();
    expect(client.getQueryData(queryKeys.session)).toBeNull();
  });
});
