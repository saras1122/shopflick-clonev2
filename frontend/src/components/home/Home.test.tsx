import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { promos, testimonials } from "@/content/marketing";
import { REDUCED_MOTION } from "@/lib/use-media-query";
import { category, mockMatchMedia, page, summary } from "@/test/fixtures";
import { navigationMock } from "@/test/navigation";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { BANNER_INTERVAL_MS, BannerCarousel } from "./BannerCarousel";
import { CategoryStrip } from "./CategoryStrip";
import { PromoBlock } from "./PromoBlock";
import { Reveal } from "./Reveal";
import { TOP_SHOES, TopShoes, TrendingShoes } from "./ShoeSections";
import { Testimonials } from "./Testimonials";

vi.mock("next/navigation", () => navigationMock);

function currentSlide() {
  return screen.getAllByRole("group", { hidden: true }).find((g) => !g.hidden)!.getAttribute("aria-label");
}

// TC-UI-07 (F3-AC8)
describe("BannerCarousel", () => {
  afterEach(() => vi.useRealTimers());

  it("shows v1's 5 banners and advances every 12 s", () => {
    vi.useFakeTimers();
    render(<BannerCarousel />);
    expect(screen.getByRole("region", { name: "Offers" })).toHaveAttribute("aria-roledescription", "carousel");
    expect(screen.getAllByRole("group", { hidden: true })).toHaveLength(5);
    expect(currentSlide()).toBe("1 of 5");
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS - 1));
    expect(currentSlide()).toBe("1 of 5");
    act(() => vi.advanceTimersByTime(1));
    expect(currentSlide()).toBe("2 of 5");
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 4));
    expect(currentSlide()).toBe("1 of 5");
  });

  it("has previous, next and dot buttons", () => {
    render(<BannerCarousel />);
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(currentSlide()).toBe("5 of 5");
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(currentSlide()).toBe("1 of 5");
    fireEvent.click(screen.getByRole("button", { name: "Go to slide 4" }));
    expect(currentSlide()).toBe("4 of 5");
    expect(screen.getByRole("button", { name: "Go to slide 4" })).toHaveAttribute("aria-current", "true");
  });

  it("keeps rotating under the mouse, as v1 did, and pauses while focused", () => {
    vi.useFakeTimers();
    render(<BannerCarousel />);
    // #37: the banner fills the screen, so pausing on hover would stop it almost always.
    fireEvent.mouseEnter(screen.getByRole("region", { name: "Offers" }));
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS));
    expect(currentSlide()).toBe("2 of 5");
    fireEvent.focus(screen.getByRole("button", { name: "Next slide" }));
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 2));
    expect(currentSlide()).toBe("2 of 5");
    fireEvent.blur(screen.getByRole("button", { name: "Next slide" }), { relatedTarget: document.body });
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS));
    expect(currentSlide()).toBe("3 of 5");
  });

  it("does not rotate under reduced motion", () => {
    mockMatchMedia([REDUCED_MOTION]);
    vi.useFakeTimers();
    render(<BannerCarousel />);
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 3));
    expect(currentSlide()).toBe("1 of 5");
  });
});

// TC-UI-08 (F3-AC9)
describe("CategoryStrip", () => {
  it("shows categories with products, links them, and scrolls with buttons", async () => {
    server.use(
      http.get("*/api/categories", () =>
        HttpResponse.json([category("airpodes", 4), category("camera", 0), category("shoes", 2)]),
      ),
    );
    const scrollBy = vi.fn();
    HTMLElement.prototype.scrollBy = scrollBy;
    renderWithClient(<CategoryStrip />);
    const list = await screen.findByRole("list", { name: "Categories" });
    const links = within(list).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Airpodes", "Shoes"]);
    expect(links[1]).toHaveAttribute("href", "/product-category?category=shoes");
    fireEvent.click(screen.getByRole("button", { name: "Scroll Categories right" }));
    fireEvent.click(screen.getByRole("button", { name: "Scroll Categories left" }));
    expect(scrollBy).toHaveBeenCalledTimes(2);
  });

  it("says so when no category has products", async () => {
    server.use(http.get("*/api/categories", () => HttpResponse.json([category("camera", 0)])));
    renderWithClient(<CategoryStrip />);
    expect(await screen.findByText("No categories to show yet.")).toBeInTheDocument();
  });
});

// TC-UI-09 (F3-AC10)
describe("marketing sections", () => {
  it("render the promo copy and testimonials from content/marketing.ts", () => {
    render(
      <>
        <PromoBlock promo={promos[0]} image={"/promo-1.jpg" as never} />
        <PromoBlock promo={promos[1]} image={"/promo-2.jpg" as never} reverse />
        <Testimonials />
      </>,
    );
    expect(screen.getByRole("heading", { name: "DINOS" })).toBeInTheDocument();
    expect(screen.getByText(/Experience the perfect blend of denim style/)).toBeInTheDocument();
    expect(screen.getByText(/Buy 1, Get 1 Free!/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: testimonials.heading })).toBeInTheDocument();
    expect(screen.getByText(testimonials.lead)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Happy ShopFlick customers" })).toBeInTheDocument();
  });
});

// TC-UI-10, TC-UI-11 (F3-AC11, F3-AC12)
describe("shoe sections", () => {
  it("Top Shoes asks for shoes and shows at most 6 cards", async () => {
    let asked: URLSearchParams | undefined;
    server.use(
      http.get("*/api/products", ({ request }) => {
        asked = new URL(request.url).searchParams;
        return HttpResponse.json(page(Array.from({ length: 8 }, (_, i) => summary({ name: `Shoe ${i}`, category: { slug: "shoes", label: "Shoes" } }))));
      }),
    );
    renderWithClient(<TopShoes />);
    await screen.findByText("Shoe 0");
    expect(screen.getAllByRole("article")).toHaveLength(TOP_SHOES);
    expect(asked?.getAll("category")).toEqual(["shoes"]);
    expect(asked?.get("size")).toBe("6");
  });

  it("What's Trending shows shoes in a scroller", async () => {
    server.use(http.get("*/api/products", () => HttpResponse.json(page([summary({ name: "Runner" }), summary({ name: "Walker" })]))));
    renderWithClient(<TrendingShoes />);
    const list = await screen.findByRole("list", { name: "What's Trending" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
  });

  it("show the empty states", async () => {
    server.use(http.get("*/api/products", () => HttpResponse.json(page([]))));
    renderWithClient(
      <>
        <TopShoes />
        <TrendingShoes />
      </>,
    );
    expect(await screen.findByText("No shoes in stock yet.")).toBeInTheDocument();
    expect(await screen.findByText("Nothing trending yet.")).toBeInTheDocument();
  });
});

// TC-UI-12 (F3-AC13)
describe("Reveal", () => {
  afterEach(() => Reflect.deleteProperty(globalThis, "IntersectionObserver"));

  it("animates in when scrolled into view", async () => {
    let trigger: (visible: boolean) => void = () => {};
    const disconnect = vi.fn();
    globalThis.IntersectionObserver = class {
      constructor(callback: IntersectionObserverCallback) {
        trigger = (visible) => callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as never);
      }
      observe() {}
      disconnect = disconnect;
    } as never;
    render(<Reveal>content</Reveal>);
    const box = screen.getByText("content");
    expect(box).toHaveAttribute("data-animated", "true");
    expect(box).toHaveClass("opacity-0");
    act(() => trigger(false));
    expect(box).toHaveClass("opacity-0");
    act(() => trigger(true));
    expect(box).toHaveClass("opacity-100");
    expect(disconnect).toHaveBeenCalled();
  });

  it("is visible without IntersectionObserver", async () => {
    render(<Reveal>content</Reveal>);
    // The fallback reveals on the next tick, so wait for the class rather than for the text.
    await waitFor(() => expect(screen.getByText("content")).toHaveClass("opacity-100"));
  });

  // #39: v1's AOS fade-left / fade-right on the booking page.
  it.each([
    ["fade-up", "translate-y-6"],
    ["fade-left", "translate-x-24"],
    ["fade-right", "-translate-x-24"],
  ] as const)("starts %s offset by %s, then settles in place", (effect, start) => {
    let trigger: (visible: boolean) => void = () => {};
    globalThis.IntersectionObserver = class {
      constructor(callback: IntersectionObserverCallback) {
        trigger = (visible) => callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as never);
      }
      observe() {}
      disconnect() {}
    } as never;
    render(<Reveal effect={effect}>content</Reveal>);
    const box = screen.getByText("content");
    expect(box).toHaveClass(start, "opacity-0");
    act(() => trigger(true));
    expect(box).not.toHaveClass(start);
    expect(box).toHaveClass("translate-x-0", "translate-y-0", "opacity-100");
  });

  it("does not animate under reduced motion", () => {
    mockMatchMedia([REDUCED_MOTION]);
    render(<Reveal>content</Reveal>);
    const box = screen.getByText("content");
    expect(box).toHaveAttribute("data-animated", "false");
    expect(box).not.toHaveClass("opacity-0");
    expect(box.className).not.toMatch(/transition/);
  });
});

describe("user events smoke", () => {
  it("uses userEvent without fake timers", async () => {
    const user = userEvent.setup();
    render(<BannerCarousel />);
    // #37: like v1, the arrows are invisible to the mouse; keyboard users still reach them.
    expect(screen.getByRole("button", { name: "Next slide" })).toHaveClass("opacity-0", "pointer-events-none");
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Next slide" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(currentSlide()).toBe("2 of 5");
  });
});
