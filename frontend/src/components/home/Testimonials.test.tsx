import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testimonials } from "@/content/marketing";
import { Testimonials } from "./Testimonials";

afterEach(() => vi.restoreAllMocks());

// #35: both placeholder testimonials start with the same words, which once gave them the same React key.
describe("Testimonials", () => {
  it("renders every paragraph without a duplicate-key warning", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Testimonials />);
    for (const text of testimonials.paragraphs) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });
});
