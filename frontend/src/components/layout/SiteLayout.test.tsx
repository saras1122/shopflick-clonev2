import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { navigationMock } from "@/test/navigation";
import { renderWithClient } from "@/test/utils";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

vi.mock("next/navigation", () => navigationMock);

describe("site layout", () => {
  it("links the wordmark to the home page and shows the session control", async () => {
    renderWithClient(<SiteHeader />);
    expect(screen.getByRole("link", { name: "ShopFlick" })).toHaveAttribute("href", "/");
    expect(await screen.findByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("renders the footer landmark", () => {
    renderWithClient(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
