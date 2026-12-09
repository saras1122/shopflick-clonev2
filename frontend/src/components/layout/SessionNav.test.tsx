import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { navigationMock, resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { SessionNav } from "./SessionNav";

vi.mock("next/navigation", () => navigationMock);
const toastError = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: toastError } }));

const user = { id: 1, name: "Asha", email: "asha@example.com", role: "GENERAL", createdAt: "2026-12-09T10:00:00Z" };

// F1-AC9: Login or Logout from GET /api/auth/me
describe("SessionNav", () => {
  beforeEach(() => {
    resetNavigation();
    document.cookie = "XSRF-TOKEN=t; path=/";
  });

  it("shows Login when signed out", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json({}, { status: 401 })));
    renderWithClient(<SessionNav />);
    expect(await screen.findByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
  });

  it("shows Login when /me fails", async () => {
    server.use(http.get("*/api/auth/me", () => HttpResponse.json({}, { status: 500 })));
    renderWithClient(<SessionNav />);
    expect(await screen.findByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("shows Logout when signed in and signs out", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(user)),
      http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),
    );
    renderWithClient(<SessionNav />);
    await userEvent.click(await screen.findByRole("button", { name: "Logout" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(await screen.findByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("tells the user when sign-out fails", async () => {
    server.use(
      http.get("*/api/auth/me", () => HttpResponse.json(user)),
      http.post("*/api/auth/logout", () => HttpResponse.json({}, { status: 500 })),
    );
    renderWithClient(<SessionNav />);
    await userEvent.click(await screen.findByRole("button", { name: "Logout" }));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });
});
