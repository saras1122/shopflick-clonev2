import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { LoginForm } from "./LoginForm";
import { ResetPasswordForm } from "./ResetPasswordForm";

vi.mock("next/navigation", async () => (await import("@/test/navigation")).navigationMock);
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const MESSAGE = "If an account exists for this email, we have sent a link to reset the password. It works for 30 minutes.";
const invalidToken = () =>
  HttpResponse.json(
    { status: 400, code: "INVALID_RESET_TOKEN", detail: "This reset link is invalid or has expired. Request a new one." },
    { status: 400, headers: { "Content-Type": "application/problem+json" } },
  );

beforeEach(() => {
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
});

// TC-PWD-13 (F11-AC1, F11-AC3, F11-AC4, F11-AC8)
describe("ForgotPasswordForm", () => {
  beforeEach(() => resetNavigation("", "/forgot-password"));

  it("shows the server's one message for any email", async () => {
    const emails: unknown[] = [];
    server.use(
      http.post("*/api/auth/password-reset/request", async ({ request }) => {
        emails.push(await request.json());
        return HttpResponse.json({ message: MESSAGE }, { status: 202 });
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "nobody@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    expect(emails).toEqual([{ email: "nobody@example.com" }]);
    await user.click(screen.getByRole("button", { name: "Try another email" }));
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it("checks the email before asking", async () => {
    const user = userEvent.setup();
    renderWithClient(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });
});

describe("ResetPasswordForm", () => {
  it("changes the password and sends the user to log in with a toast", async () => {
    let body: unknown;
    server.use(
      http.post("*/api/auth/password-reset/confirm", async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    resetNavigation("token=abc_DEF-123", "/reset-password");
    const user = userEvent.setup();
    renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "NewPassword9");
    await user.type(screen.getByLabelText("Confirm new password"), "NewPassword9");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login"));
    expect(body).toEqual({ token: "abc_DEF-123", password: "NewPassword9", confirmPassword: "NewPassword9" });
    expect(toast.success).toHaveBeenCalledWith("Password changed. Please sign in with your new password.");
  });

  it("checks the passwords as sign-up does", async () => {
    resetNavigation("token=abc", "/reset-password");
    const user = userEvent.setup();
    renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "short");
    await user.type(screen.getByLabelText("Confirm new password"), "other");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
  });

  it("turns an invalid or used token into a link to request a new one", async () => {
    server.use(http.post("*/api/auth/password-reset/confirm", invalidToken));
    resetNavigation("token=used", "/reset-password");
    const user = userEvent.setup();
    renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "NewPassword9");
    await user.type(screen.getByLabelText("Confirm new password"), "NewPassword9");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This reset link is invalid or has expired.");
    expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute("href", "/forgot-password");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows the invalid-link state straight away without a token", () => {
    resetNavigation("", "/reset-password");
    renderWithClient(<ResetPasswordForm />);
    expect(screen.getByRole("link", { name: "Request a new link" })).toBeInTheDocument();
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });
});

describe("LoginForm", () => {
  it("links Forgot password? to /forgot-password", () => {
    resetNavigation("", "/login");
    renderWithClient(<LoginForm />);
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/forgot-password");
  });
});
