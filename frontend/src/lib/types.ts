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

export type OrderStatus = "PENDING" | "SHIPPED" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";

/** The history tabs (O3): `open` is On Shipping. */
export type OrderTab = "open" | "delivered" | "cancelled";

export type ShippingDto = { fullName: string; email: string; mobile: string; address: string; pincode: string; city: string };

export type OrderItemDto = {
  productId: number;
  name: string;
  category: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderSummaryDto = {
  id: number;
  number: string;
  status: OrderStatus;
  createdAt: string;
  itemCount: number;
  total: number;
  previewItems: OrderItemDto[];
};

export type StatusChangeDto = { from: OrderStatus | null; to: OrderStatus; at: string; by: "SHOPPER" | "ADMIN" | "SYSTEM" };

export type OrderDetailDto = OrderSummaryDto & {
  items: OrderItemDto[];
  shipping: ShippingDto;
  subtotal: number;
  fee: number;
  feeLabel: string;
  estimatedDelivery: string;
  history: StatusChangeDto[];
  cancellable: boolean;
};

export type StoreContactDto = { address: string[]; email: string; phones: string[] };

/** O1 (F5-AC1…3). */
export type CheckoutPreviewDto = {
  items: CartLineDto[];
  itemCount: number;
  subtotal: number;
  fee: number;
  feeLabel: string;
  total: number;
  estimatedDelivery: string;
  storeContact: StoreContactDto;
};

/** Why "Buy again" left an order line out of the cart (O6, F15-AC3). */
export type BuyAgainSkipReason = "UNAVAILABLE" | "OUT_OF_STOCK" | "ALREADY_IN_CART";

/** A line "Buy again" added; `quantity < requested` when stock was lower (F15-AC2). */
export type BuyAgainAddedDto = { productId: number; name: string; requested: number; quantity: number };

/** A line "Buy again" skipped; `name` is the name on the order. */
export type BuyAgainSkippedDto = { productId: number; name: string; requested: number; reason: BuyAgainSkipReason };

/** O6 response (F15-AC1): the new cart, priced by the server, and what was added or skipped. */
export type BuyAgainResultDto = { cart: CartDto; added: BuyAgainAddedDto[]; skipped: BuyAgainSkippedDto[] };

/** One entry of an INSUFFICIENT_STOCK problem's `lines` (F5-AC5). */
export type ShortageLine = { productId: number; name: string; requested: number; available: number };

/** I1 response (F8-AC4). */
export type ImageDto = { id: string; url: string; contentType: string; sizeBytes: number };

/** P1–P6: a product as admins see it, archived ones included (F8). */
export type AdminProductDto = ProductDetailDto & { archived: boolean; version: number; updatedAt: string };

/** P3/P4 body. The server validates it again and decides everything it stores. */
export type ProductRequest = {
  name: string;
  brand: string;
  categorySlug: string;
  imageIds: string[];
  mrp: number;
  sellingPrice: number;
  stock: number;
  description?: string;
  version?: number;
};

/** P1 filters; `archived` absent means both. */
export type AdminProductFilters = { q: string; category: string; archived: "" | "true" | "false"; page: number };

/** R1 row (F9-AC1). */
export type CustomerDto = { id: number; name: string | null; email: string | null };
export type AdminOrderSummaryDto = OrderSummaryDto & { customer: CustomerDto; city: string; pincode: string };

/** R2/R3 (F9-AC3…5): `allowedStatuses` are the moves the server will accept now. */
export type AdminOrderDetailDto = Omit<OrderDetailDto, "previewItems" | "cancellable"> & {
  customer: CustomerDto;
  version: number;
  allowedStatuses: OrderStatus[];
};

/** R1 `sort`: order date, newest first (the default) or oldest first. */
export type AdminOrderSort = "newest" | "oldest";
export type AdminOrderFilters = { q: string; statuses: OrderStatus[]; sort: AdminOrderSort; page: number };

/** N1–N4 (API_SPEC §6.4). */
export type AnalyticsRange = "7d" | "30d" | "12m" | "5y";
export type SalesDto = { range: AnalyticsRange; buckets: { label: string; orders: number; units: number }[] };
export type CitiesDto = { range: AnalyticsRange; slices: { label: string; orders: number }[] };
export type CategoriesDto = { range: AnalyticsRange; slices: { label: string; units: number }[] };
export type RevenueDto = { range: AnalyticsRange; buckets: { label: string; revenue: number }[] };
export type AnalyticsKind = "sales" | "cities" | "categories" | "revenue";
export type AnalyticsDto = SalesDto | CitiesDto | CategoriesDto | RevenueDto;
