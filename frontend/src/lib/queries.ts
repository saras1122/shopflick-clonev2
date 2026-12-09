"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, isApiError } from "./api";
import type { LoginInput, SignUpInput } from "./schemas";
import type { UserDto } from "./types";

/**
 * Query keys and hooks (ARCHITECTURE §4). Every hook uses a key from queryKeys, so mutations can
 * invalidate exactly the views they make stale. Feature hooks are added phase by phase.
 */
export const queryKeys = {
  session: ["session"] as const,
};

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
