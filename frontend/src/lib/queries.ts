"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api, isApiError } from "./api";
import { productsApiSearch, type BrowseState } from "./browse-params";
import type { LoginInput, SignUpInput } from "./schemas";
import type { CartDto, CategoryDto, PageResponse, ProductDetailDto, ProductSummaryDto, UserDto } from "./types";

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
};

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
