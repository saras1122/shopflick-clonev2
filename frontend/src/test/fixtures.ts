import type { AdminProductDto, CartDto, CartLineDto, CategoryDto, CheckoutPreviewDto, OrderDetailDto, OrderItemDto, OrderSummaryDto, PageResponse, ProductDetailDto, ProductSummaryDto } from "@/lib/types";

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

export function orderItem(overrides: Partial<OrderItemDto> = {}): OrderItemDto {
  return { productId: 7, name: "boAt Airdopes 141", category: "airpodes", imageUrl: null, unitPrice: 1299, quantity: 1, lineTotal: 1299, ...overrides };
}

export function orderSummary(overrides: Partial<OrderSummaryDto> = {}): OrderSummaryDto {
  return {
    id: 5,
    number: "SF-2026-000005",
    status: "PENDING",
    createdAt: "2026-12-09T10:15:00Z",
    itemCount: 1,
    total: 1399,
    previewItems: [orderItem()],
    ...overrides,
  };
}

export function orderDetail(overrides: Partial<OrderDetailDto> = {}): OrderDetailDto {
  const items = overrides.items ?? [orderItem()];
  return {
    ...orderSummary(),
    items,
    previewItems: items.slice(0, 2),
    shipping: { fullName: "Asha Rao", email: "asha@example.com", mobile: "0987654321", address: "12 MG Road", pincode: "110001", city: "Delhi" },
    subtotal: 1299,
    fee: 100,
    feeLabel: "Tax",
    estimatedDelivery: "2026-12-14",
    history: [{ from: null, to: "PENDING", at: "2026-12-09T10:15:00Z", by: "SHOPPER" }],
    cancellable: true,
    ...overrides,
  };
}

export function checkoutPreview(overrides: Partial<CheckoutPreviewDto> = {}): CheckoutPreviewDto {
  return {
    items: [cartLine({ quantity: 2, lineTotal: 2598 })],
    itemCount: 2,
    subtotal: 2598,
    fee: 100,
    feeLabel: "Tax",
    total: 2698,
    estimatedDelivery: "2026-12-14",
    storeContact: { address: ["795 Fake Ave, Door 6", "Wonderland, CA 94107, USA"], email: "info@yourdomain.com", phones: ["+440 875369208"] },
    ...overrides,
  };
}

export const adminUser = { id: 99, name: "Meera Admin", email: "meera@example.com", role: "ADMIN", createdAt: "2026-12-01T10:00:00Z" };

export function adminProduct(overrides: Partial<AdminProductDto> = {}): AdminProductDto {
  return { ...detail(overrides), archived: false, version: 3, updatedAt: "2026-12-09T10:00:00Z", ...overrides };
}
