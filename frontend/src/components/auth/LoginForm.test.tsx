import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { navigationMock, resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { LoginForm } from "./LoginForm";

vi.mock("next/navigation", () => navigationMock);

const user = { id: 1, name: "Asha", email: "asha@example.com", role: "GENERAL", createdAt: "2026-12-09T10:00:00Z" };

async function fill(email: string, password: string) {
  await userEvent.type(screen.getByLabelText("Email"), email);
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Login" }));
}

// TC-AUTH-21 (login part)
describe("LoginForm", () => {
  beforeEach(() => {
    resetNavigation("next=/cart");
    document.cookie = "XSRF-TOKEN=t; path=/";
  });

  it("toggles password visibility", async () => {
    renderWithClient(<LoginForm />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: /hide password/i })).toHaveAttribute("aria-pressed", "true");
  });

  it("validates before sending", async () => {
    renderWithClient(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(await screen.findByText("Enter your email")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
  });

  it("signs in and goes to a safe next path", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(user)));
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Password1");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/cart"));
  });

  it("ignores an unsafe next path", async () => {
    resetNavigation("next=//evil.com");
    server.use(http.post("*/api/auth/login", () => HttpResponse.json(user)));
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Password1");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  });

  it("shows the single bad-credentials message", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json({ code: "BAD_CREDENTIALS", detail: "Email or password is incorrect" }, { status: 401 }),
      ),
    );
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Wrong1234");
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows the lockout message", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { code: "TOO_MANY_ATTEMPTS", detail: "Too many failed sign-in attempts. Try again in 15 minutes." },
          { status: 429, headers: { "Retry-After": "900" } },
        ),
      ),
    );
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Wrong1234");
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again in 15 minutes");
  });

  it("maps server field errors onto the form", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json(
          { code: "VALIDATION_FAILED", detail: "Some fields are not valid.", errors: [{ field: "email", message: "must not be blank" }] },
          { status: 400 },
        ),
      ),
    );
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Password1");
    expect(await screen.findByText("must not be blank")).toBeInTheDocument();
  });

  it("shows a generic message when the network fails", async () => {
    server.use(http.post("*/api/auth/login", () => HttpResponse.error()));
    renderWithClient(<LoginForm />);
    await fill("asha@example.com", "Password1");
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server");
  });

  it("links to password reset and sign-up", () => {
    renderWithClient(<LoginForm />);
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/forgot-password");
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/sign-up");
  });
});
