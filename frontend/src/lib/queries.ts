"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api, isApiError } from "./api";
import { productsApiSearch, type BrowseState } from "./browse-params";
import type { ForgotPasswordInput, LoginInput, ResetPasswordInput, ShippingInput, SignUpInput } from "./schemas";
import type {
  AdminOrderDetailDto,
  AdminOrderFilters,
  AdminOrderSummaryDto,
  AdminProductDto,
  AdminProductFilters,
  AnalyticsDto,
  AnalyticsKind,
  AnalyticsRange,
  CartDto,
  CategoryDto,
  CheckoutPreviewDto,
  ImageDto,
  OrderDetailDto,
  OrderStatus,
  OrderSummaryDto,
  OrderTab,
  PageResponse,
  ProductDetailDto,
  ProductRequest,
  ProductSummaryDto,
  Role,
  UserDto,
  WishlistIdsDto,
  WishlistItemDto,
} from "./types";

/**
 * Query keys and hooks (ARCHITECTURE §4). Every hook uses a key from queryKeys, so mutations can
 * invalidate exactly the views they make stale. Feature hooks are added phase by phase.
 */
export const queryKeys = {
  session: ["session"] as const,
  categories: ["categories"] as const,
  products: (state: BrowseState, size: number) => ["products", state, size] as const,
  product: (id: string) => ["product", id] as const,
  recommendations: (id: string) => ["recommendations", id] as const,
  cart: ["cart"] as const,
  checkoutPreview: ["checkout-preview"] as const,
  wishlist: (page: number) => ["wishlist", page] as const,
  wishlistIds: ["wishlist-ids"] as const,
  orders: (tab: OrderTab) => ["orders", tab] as const,
  order: (id: string) => ["order", id] as const,
  adminUsers: (q: string, page: number) => ["admin-users", q, page] as const,
  adminProducts: (filters: AdminProductFilters) => ["admin-products", filters] as const,
  adminOrders: (filters: AdminOrderFilters) => ["admin-orders", filters] as const,
  adminOrder: (id: number) => ["admin-order", id] as const,
  analytics: (kind: AnalyticsKind, range: AnalyticsRange) => ["analytics", kind, range] as const,
};

/** Page size of the admin users table (F7-AC6) and the admin product grid (F8-AC1). */
export const ADMIN_USERS_PAGE_SIZE = 20;
export const ADMIN_PRODUCTS_PAGE_SIZE = 24;
export const ADMIN_ORDERS_PAGE_SIZE = 20;

/** Page size of the order history (F6-AC8). */
export const ORDERS_PAGE_SIZE = 10;

/** Page size of the wishlist page (F13-AC6). */
export const WISHLIST_PAGE_SIZE = 24;

/** Page size of the shop and search pages (F2-AC7). */
export const BROWSE_PAGE_SIZE = 24;

const CATALOGUE_STALE_MS = 60_000;

/** A5. Signed out is `null`, not an error. */
export async function fetchSession(): Promise<UserDto | null> {
  try {
    return await api.get<UserDto>("/auth/me");
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  }
}

export function useSession() {
  return useQuery({ queryKey: queryKeys.session, queryFn: fetchSession, staleTime: 60_000 });
}

/**
 * Swaps the signed-in user (F1-AC12, F4-AC12). Every other cached query is dropped, so nothing of the
 * previous user survives, and the session is written into the existing query, so views already on
 * screen (header links, cart badge) re-render at once. `clear()` would drop that query from under them
 * without telling them, leaving a stale badge after logout.
 */
function switchUser(queryClient: QueryClient, user: UserDto | null) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.session[0] });
  queryClient.setQueryData(queryKeys.session, user);
}

/** A3. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => api.post<UserDto>("/auth/login", input),
    onSuccess: (user) => switchUser(queryClient, user),
  });
}

/** A2. */
export function useRegister() {
  return useMutation({ mutationFn: (input: SignUpInput) => api.post<UserDto>("/auth/register", input) });
}

/** A4. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>("/auth/logout"),
    onSuccess: () => switchUser(queryClient, null),
  });
}

/** A6 (F11-AC1): the answer is the same whether or not the email has an account. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => api.post<{ message: string }>("/auth/password-reset/request", input),
  });
}

/** A7 (F11-AC3, F11-AC6): the server ends every session, this browser's included. */
export function useConfirmPasswordReset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ResetPasswordInput & { token: string }) => api.post<void>("/auth/password-reset/confirm", input),
    onSuccess: () => switchUser(queryClient, null),
  });
}

/** C1. */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<CategoryDto[]>("/categories"),
    staleTime: 5 * CATALOGUE_STALE_MS,
  });
}

/** C2, one page at a time with "Load more" (F2-AC7). */
export function useProductPages(state: BrowseState, size = BROWSE_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: queryKeys.products(state, size),
    queryFn: ({ pageParam }) => api.get<PageResponse<ProductSummaryDto>>(`/products${productsApiSearch(state, pageParam, size)}`),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
    staleTime: CATALOGUE_STALE_MS,
  });
}

/** C2, the first page only: home page sections. */
export function useProducts(state: BrowseState, size: number) {
  return useQuery({
    queryKey: queryKeys.products(state, size),
    queryFn: () => api.get<PageResponse<ProductSummaryDto>>(`/products${productsApiSearch(state, 0, size)}`),
    staleTime: CATALOGUE_STALE_MS,
  });
}

/** C3. A 404 is not retried; the page shows the not-found view (F2-AC19). */
export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: () => api.get<ProductDetailDto>(`/products/${encodeURIComponent(id)}`),
    staleTime: CATALOGUE_STALE_MS,
  });
}

/** C4. */
export function useRecommendations(id: string) {
  return useQuery({
    queryKey: queryKeys.recommendations(id),
    queryFn: () => api.get<ProductSummaryDto[]>(`/products/${encodeURIComponent(id)}/recommendations`),
    staleTime: CATALOGUE_STALE_MS,
  });
}

/** K1. Only asked for with a session; guests have no cart (and the badge stays hidden). */
export function useCart() {
  const session = useSession();
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: () => api.get<CartDto>("/cart"),
    enabled: Boolean(session.data),
  });
}

/** K2. The response is the new cart, so it replaces the cached one (badge and page update at once). */
export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => api.post<CartDto>("/cart/items", { productId }),
    onSuccess: (cart) => queryClient.setQueryData(queryKeys.cart, cart),
  });
}

/** K3. Quantity 1…stock; the server checks stock again (F4-AC5). */
export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      api.patch<CartDto>(`/cart/items/${itemId}`, { quantity }),
    onSuccess: (cart) => queryClient.setQueryData(queryKeys.cart, cart),
  });
}

/** K4. Answers 204, so the cart is fetched again. */
export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => api.delete<void>(`/cart/items/${itemId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cart }),
  });
}

/** W1, one page at a time with `?page=` in the URL (F13-AC6, F13-AC8). Only asked for with a session. */
export function useWishlist(page: number) {
  const session = useSession();
  return useQuery({
    queryKey: queryKeys.wishlist(page),
    queryFn: () => api.get<PageResponse<WishlistItemDto>>(`/wishlist?page=${page}&size=${WISHLIST_PAGE_SIZE}`),
    enabled: Boolean(session.data),
    placeholderData: keepPreviousData,
  });
}

/** W2: the saved ids, so every heart knows its state from one request (F13-AC7). Guests have none. */
export function useWishlistIds() {
  const session = useSession();
  return useQuery({
    queryKey: queryKeys.wishlistIds,
    queryFn: () => api.get<WishlistIdsDto>("/wishlist/ids"),
    enabled: Boolean(session.data),
  });
}

/** Save and remove change both the list and the hearts. */
function invalidateWishlist(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
  void queryClient.invalidateQueries({ queryKey: queryKeys.wishlistIds });
}

/** Updates the cached ids at once, so the heart fills or empties before the refetch. */
function setSaved(queryClient: QueryClient, productId: number, saved: boolean) {
  queryClient.setQueryData<WishlistIdsDto>(queryKeys.wishlistIds, (old) => {
    if (!old) return old;
    const others = old.productIds.filter((id) => id !== productId);
    return { productIds: saved ? [productId, ...others] : others };
  });
}

/** W3. Idempotent on the server (F13-AC2). */
export function useSaveToWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => api.put<void>(`/wishlist/items/${productId}`),
    onSuccess: (_, productId) => {
      setSaved(queryClient, productId, true);
      invalidateWishlist(queryClient);
    },
  });
}

/** W4. */
export function useRemoveFromWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => api.delete<void>(`/wishlist/items/${productId}`),
    onSuccess: (_, productId) => {
      setSaved(queryClient, productId, false);
      invalidateWishlist(queryClient);
    },
  });
}

/** W5 (F13-AC9): the answer is the new cart, so the badge updates at once; the wishlist and checkout ask again. */
export function useMoveToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => api.post<CartDto>(`/wishlist/items/${productId}/move-to-cart`),
    onSuccess: (cart, productId) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      setSaved(queryClient, productId, false);
      invalidateWishlist(queryClient);
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: queryKeys.checkoutPreview });
    },
    // A 404 or 409 means the list on screen is out of date: ask again.
    onError: () => invalidateWishlist(queryClient),
  });
}

/** Stock changed: every catalogue view (cards, product page, recommendations) must ask again. */
function invalidateStock(queryClient: QueryClient) {
  for (const key of [["products"], ["product"], ["recommendations"]]) {
    void queryClient.invalidateQueries({ queryKey: key });
  }
}

/** After checkout finds the cart out of date (sold out, unavailable): the cart, its badge and stock views ask again. */
export function useRefreshCart() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    invalidateStock(queryClient);
  };
}

/** O1. Always fresh: the shopper is about to pay this. */
export function useCheckoutPreview() {
  return useQuery({
    queryKey: queryKeys.checkoutPreview,
    queryFn: () => api.get<CheckoutPreviewDto>("/checkout/preview"),
    staleTime: 0,
  });
}

/** O2. On success the cart is empty, stock is lower and the new order is cached for its page. */
export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (shipping: ShippingInput) => api.post<OrderDetailDto>("/orders", { shipping }),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(String(order.id)), order);
      queryClient.setQueryData<CartDto>(queryKeys.cart, { items: [], totalQuantity: 0, subtotal: 0 });
      queryClient.removeQueries({ queryKey: queryKeys.checkoutPreview });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      invalidateStock(queryClient);
    },
  });
}

/** O3, ten at a time with "Load more" (F6-AC8). */
export function useOrders(tab: OrderTab) {
  return useInfiniteQuery({
    queryKey: queryKeys.orders(tab),
    queryFn: ({ pageParam }) =>
      api.get<PageResponse<OrderSummaryDto>>(`/orders?tab=${tab}&page=${pageParam}&size=${ORDERS_PAGE_SIZE}`),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });
}

/** O4. Someone else's order is a 404 and is not retried. */
export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => api.get<OrderDetailDto>(`/orders/${encodeURIComponent(id)}`),
  });
}

/** O5. The order comes back CANCELLED and its stock is back on sale. */
export function useCancelOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<OrderDetailDto>(`/orders/${encodeURIComponent(id)}/cancel`),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(id), order);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      invalidateStock(queryClient);
    },
  });
}

/** U1 (F7-AC6). Keeps the previous page on screen while the next one loads. */
export function useAdminUsers(q: string, page: number) {
  return useQuery({
    queryKey: queryKeys.adminUsers(q, page),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), size: String(ADMIN_USERS_PAGE_SIZE) });
      if (q) params.set("q", q);
      return api.get<PageResponse<UserDto>>(`/admin/users?${params}`);
    },
    placeholderData: keepPreviousData,
  });
}

/** U2 (F7-AC5). The changed row is updated in every cached page. */
export function useChangeRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => api.patch<UserDto>(`/admin/users/${id}/role`, { role }),
    onSuccess: (user) => {
      queryClient.setQueriesData<PageResponse<UserDto>>({ queryKey: ["admin-users"] }, (old) =>
        old ? { ...old, items: old.items.map((u) => (u.id === user.id ? user : u)) } : old,
      );
    },
  });
}

/** P1 (F8-AC1). */
export function useAdminProducts(filters: AdminProductFilters) {
  return useQuery({
    queryKey: queryKeys.adminProducts(filters),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(filters.page), size: String(ADMIN_PRODUCTS_PAGE_SIZE) });
      if (filters.q) params.set("q", filters.q);
      if (filters.category) params.set("category", filters.category);
      if (filters.archived) params.set("archived", filters.archived);
      return api.get<PageResponse<AdminProductDto>>(`/admin/products?${params}`);
    },
    placeholderData: keepPreviousData,
  });
}

/** After a product changes, the admin grid and every storefront view ask again (F8-AC8). */
function invalidateCatalogue(queryClient: QueryClient) {
  for (const key of [["admin-products"], ["products"], ["product"], ["recommendations"], ["categories"], ["cart"]]) {
    void queryClient.invalidateQueries({ queryKey: key });
  }
}

/** P3 without `id`, P4 with it (F8-AC2, F8-AC3). */
export function useSaveProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, product }: { id?: number; product: ProductRequest }) =>
      id === undefined
        ? api.post<AdminProductDto>("/admin/products", product)
        : api.put<AdminProductDto>(`/admin/products/${id}`, product),
    onSuccess: () => invalidateCatalogue(queryClient),
  });
}

/** P5/P6 (F8-AC9). */
export function useSetArchived() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: number; archived: boolean }) =>
      api.post<AdminProductDto>(`/admin/products/${id}/${archived ? "archive" : "unarchive"}`),
    onSuccess: () => invalidateCatalogue(queryClient),
  });
}

/** I1 (F8-AC4): one file per request. */
export function uploadImage(file: File): Promise<ImageDto> {
  const body = new FormData();
  body.append("file", file);
  return api.post<ImageDto>("/admin/images", body);
}

/** R1 (F9-AC1, F9-AC2, F9-AC7). */
export function useAdminOrders(filters: AdminOrderFilters) {
  return useQuery({
    queryKey: queryKeys.adminOrders(filters),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(filters.page), size: String(ADMIN_ORDERS_PAGE_SIZE) });
      if (filters.q) params.set("q", filters.q);
      if (filters.sort === "oldest") params.set("sort", "oldest");
      filters.statuses.forEach((status) => params.append("status", status));
      return api.get<PageResponse<AdminOrderSummaryDto>>(`/admin/orders?${params}`);
    },
    placeholderData: keepPreviousData,
  });
}

/** R2 (F9-AC3). Always fresh: the admin is about to change it. */
export function useAdminOrder(id: number | null) {
  return useQuery({
    queryKey: queryKeys.adminOrder(id ?? 0),
    queryFn: () => api.get<AdminOrderDetailDto>(`/admin/orders/${id}`),
    enabled: id !== null,
    staleTime: 0,
  });
}

/** R3 (F9-AC4): the list, the shopper's views, stock and analytics all ask again. */
export function useChangeOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, version }: { id: number; status: OrderStatus; version: number }) =>
      api.patch<AdminOrderDetailDto>(`/admin/orders/${id}/status`, { status, version }),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.adminOrder(order.id), order);
      for (const key of [["admin-orders"], ["orders"], ["order"], ["analytics"]]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      invalidateStock(queryClient);
    },
  });
}

/** N1–N4 (F10). */
export function useAnalytics<T extends AnalyticsDto>(kind: AnalyticsKind, range: AnalyticsRange) {
  return useQuery({
    queryKey: queryKeys.analytics(kind, range),
    queryFn: () => api.get<T>(`/admin/analytics/${kind}?range=${range}`),
    placeholderData: keepPreviousData,
  });
}
