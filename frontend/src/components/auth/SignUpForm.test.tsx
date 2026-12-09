import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { navigationMock, resetNavigation, router } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { SignUpForm } from "./SignUpForm";

vi.mock("next/navigation", () => navigationMock);
const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { success: toastSuccess, error: vi.fn() } }));

async function fill(confirm = "Password1") {
  await userEvent.type(screen.getByLabelText("Name"), "Asha");
  await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "Password1");
  await userEvent.type(screen.getByLabelText("Confirm password"), confirm);
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
}

// TC-AUTH-21 (sign-up part)
describe("SignUpForm", () => {
  beforeEach(() => {
    resetNavigation();
    toastSuccess.mockReset();
    document.cookie = "XSRF-TOKEN=t; path=/";
  });

  it("checks that the passwords match before sending", async () => {
    let called = false;
    server.use(http.post("*/api/auth/register", () => { called = true; return HttpResponse.json({}, { status: 201 }); }));
    renderWithClient(<SignUpForm />);
    await fill("Password2");
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("shows a taken email under the email field", async () => {
    server.use(
      http.post("*/api/auth/register", () =>
        HttpResponse.json(
          {
            code: "EMAIL_TAKEN",
            detail: "An account with this email already exists",
            errors: [{ field: "email", message: "An account with this email already exists" }],
          },
          { status: 409 },
        ),
      ),
    );
    renderWithClient(<SignUpForm />);
    await fill();
    const message = await screen.findByText("An account with this email already exists");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-describedby", message.id);
  });

  it("shows the problem detail when there are no field errors", async () => {
    server.use(http.post("*/api/auth/register", () => HttpResponse.json({ detail: "Server is busy" }, { status: 503 })));
    renderWithClient(<SignUpForm />);
    await fill();
    expect(await screen.findByRole("alert")).toHaveTextContent("Server is busy");
  });

  it("goes to /login with a toast after success", async () => {
    server.use(http.post("*/api/auth/register", () => HttpResponse.json({ id: 1 }, { status: 201 })));
    renderWithClient(<SignUpForm />);
    await fill();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login"));
    expect(toastSuccess).toHaveBeenCalledWith("Account created. Please sign in.");
  });
});
