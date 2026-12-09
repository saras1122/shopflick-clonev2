import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

describe("site layout", () => {
  it("links the wordmark to the home page", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "ShopFlick" })).toHaveAttribute("href", "/");
  });

  it("renders the footer landmark", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
