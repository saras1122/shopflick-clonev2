"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, isApiError } from "./api";
import { productsApiSearch, type BrowseState } from "./browse-params";
import type { LoginInput, SignUpInput } from "./schemas";
import type { CategoryDto, PageResponse, ProductDetailDto, ProductSummaryDto, UserDto } from "./types";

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

/** A3. Drops every cached query first, so nothing of a previous user survives (F1-AC12). */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => api.post<UserDto>("/auth/login", input),
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, user);
    },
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
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, null);
    },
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
