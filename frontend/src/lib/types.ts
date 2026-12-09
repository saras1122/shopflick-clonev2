/** Shared DTOs, mirroring API_SPEC §1.3. */
export type Role = "GENERAL" | "ADMIN";

export type UserDto = { id: number; name: string; email: string; role: Role; createdAt: string };

export type PageResponse<T> = { items: T[]; page: number; size: number; totalItems: number; totalPages: number };

export type CategoryDto = { slug: string; label: string; productCount: number; imageUrl: string | null };

export type CategoryRef = { slug: string; label: string };

export type ProductSummaryDto = {
  id: number;
  name: string;
  brand: string;
  category: CategoryRef;
  mrp: number;
  sellingPrice: number;
  inStock: boolean;
  stock: number;
  imageUrl: string | null;
};

export type ProductDetailDto = ProductSummaryDto & {
  description: string | null;
  images: { id: string; url: string }[];
  createdAt: string;
};

export type ProductSort = "newest" | "price_asc" | "price_desc";

/** One cart line (K1–K3). Line total, availability and stock are computed by the server. */
export type CartLineDto = {
  id: number;
  product: ProductSummaryDto;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  available: boolean;
  availableStock: number;
};

/** The whole cart (K1–K3, F4-AC9). */
export type CartDto = {
  items: CartLineDto[];
  totalQuantity: number;
  subtotal: number;
};
