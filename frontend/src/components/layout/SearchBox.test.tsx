import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigationMock, pathname, resetNavigation, router, searchParams } from "@/test/navigation";
import { SEARCH_DEBOUNCE_MS, SearchBox } from "./SearchBox";

vi.mock("next/navigation", () => navigationMock);

function type(text: string) {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), { target: { value: text } });
}

// TC-CAT-21
describe("SearchBox", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetNavigation();
  });
  afterEach(() => vi.useRealTimers());

  it("navigates 300 ms after the last keystroke, URL-encoded", () => {
    render(<SearchBox />);
    type("a");
    act(() => vi.advanceTimersByTime(200));
    type("a&b");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(router.push).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/search?q=a%26b");
  });

  it("never navigates on mount", () => {
    resetNavigation("q=air", "/search");
    render(<SearchBox />);
    act(() => vi.advanceTimersByTime(1000));
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toHaveValue("air");
  });

  it("keeps the page's categories and sort and replaces the entry while on /search", () => {
    resetNavigation("q=air&category=shoes&category=watches&sort=price_asc", "/search");
    render(<SearchBox />);
    type("airx");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.replace).toHaveBeenCalledWith("/search?q=airx&category=shoes&category=watches&sort=price_asc");
  });

  it("keeps the price and stock filters (TC-CAT-33)", () => {
    resetNavigation("category=shoes&minPrice=500&maxPrice=2000.5&inStock=true", "/product-category");
    render(<SearchBox />);
    type("pods");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.push).toHaveBeenCalledWith("/search?q=pods&category=shoes&minPrice=500&maxPrice=2000.5&inStock=true");
  });

  it("goes to /search when cleared, still keeping filters", () => {
    resetNavigation("category=shoes&sort=price_desc", "/product-category");
    render(<SearchBox />);
    type("x");
    type("");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.push).toHaveBeenCalledWith("/search?category=shoes&sort=price_desc");

    resetNavigation("", "/");
    render(<SearchBox />);
    const [, second] = screen.getAllByRole("searchbox");
    fireEvent.change(second!, { target: { value: " " } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.push).toHaveBeenCalledWith("/search");
  });

  it("does not carry filters from other pages", () => {
    resetNavigation("category=shoes", "/product/5");
    render(<SearchBox />);
    type("air");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.push).toHaveBeenCalledWith("/search?q=air");
  });

  it("submits at once with Enter", () => {
    render(<SearchBox />);
    type("shoe");
    fireEvent.submit(screen.getByRole("search"));
    expect(router.push).toHaveBeenCalledWith("/search?q=shoe");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("follows the URL when it changes (Back), unless the user is typing", () => {
    resetNavigation("q=air", "/search");
    const { rerender } = render(<SearchBox />);
    searchParams.current = new URLSearchParams("q=shoe");
    rerender(<SearchBox />);
    expect(screen.getByRole("searchbox")).toHaveValue("shoe");

    type("typing");
    searchParams.current = new URLSearchParams("q=other");
    rerender(<SearchBox />);
    expect(screen.getByRole("searchbox")).toHaveValue("typing");

    pathname.current = "/";
    searchParams.current = new URLSearchParams();
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    rerender(<SearchBox />);
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });
});
