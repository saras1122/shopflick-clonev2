import type { CartDto, CartLineDto, CategoryDto, PageResponse, ProductDetailDto, ProductSummaryDto } from "@/lib/types";

let nextId = 1;

export function summary(overrides: Partial<ProductSummaryDto> = {}): ProductSummaryDto {
  const id = overrides.id ?? nextId++;
  return {
    id,
    name: `Product ${id}`,
    brand: "boAt",
    category: { slug: "airpodes", label: "Airpodes" },
    mrp: 2990,
    sellingPrice: 1299,
    inStock: true,
    stock: 10,
    imageUrl: `/api/images/img-${id}`,
    ...overrides,
  };
}

export function detail(overrides: Partial<ProductDetailDto> = {}): ProductDetailDto {
  const base = summary(overrides);
  return {
    ...base,
    description: "Line one\nLine two",
    images: [
      { id: "a", url: "/api/images/a" },
      { id: "b", url: "/api/images/b" },
    ],
    createdAt: "2026-12-09T10:00:00Z",
    ...overrides,
  };
}

export function page<T>(items: T[], overrides: Partial<PageResponse<T>> = {}): PageResponse<T> {
  return { items, page: 0, size: 24, totalItems: items.length, totalPages: items.length ? 1 : 0, ...overrides };
}

export function category(slug: string, productCount = 1, label = slug[0]!.toUpperCase() + slug.slice(1)): CategoryDto {
  return { slug, label, productCount, imageUrl: productCount ? `/api/images/cat-${slug}` : null };
}

/** Matches window.matchMedia queries for tests; `matches` lists the queries that should match. */
export function mockMatchMedia(matches: string[] = []) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matches.includes(query),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

export function cartLine(overrides: Partial<CartLineDto> = {}): CartLineDto {
  const line: CartLineDto = {
    id: 1,
    product: summary({ id: 7, name: "boAt Airdopes 141", stock: 5 }),
    unitPrice: 1299,
    quantity: 1,
    lineTotal: 1299,
    available: true,
    availableStock: 5,
    ...overrides,
  };
  return line;
}

/** A cart whose totals are summed from its lines (the server does this for real). */
export function cart(items: CartLineDto[] = []): CartDto {
  return {
    items,
    totalQuantity: items.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: items.reduce((sum, line) => sum + line.lineTotal, 0),
  };
}

export const shopper = { id: 1, name: "Asha", email: "asha@example.com", role: "GENERAL", createdAt: "2026-12-09T10:00:00Z" };
