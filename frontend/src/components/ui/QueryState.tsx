"use client";

import type { ReactNode } from "react";
import { isApiError } from "@/lib/api";

/** The parts of a TanStack Query result that QueryState needs. */
export type QueryLike<T> = {
  status: "pending" | "error" | "success";
  data: T | undefined;
  error: unknown;
  isFetching?: boolean;
  refetch: () => unknown;
};

type Props<T> = {
  query: QueryLike<T>;
  children: (data: T) => ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  loading?: ReactNode;
  label?: string;
};

/**
 * Renders the loading, error and empty states of a data view the same way everywhere
 * (UI_DESIGN §3): a skeleton, the problem detail with Retry, or an empty message.
 */
export function QueryState<T>({ query, children, isEmpty, empty, loading, label = "content" }: Props<T>) {
  if (query.status === "pending") {
    return (
      <div role="status" aria-live="polite" aria-label={`Loading ${label}`}>
        {loading ?? <div className="h-24 w-full animate-pulse rounded-[var(--radius-card)] bg-gray-200" />}
      </div>
    );
  }

  if (query.status === "error") {
    const message = isApiError(query.error) ? query.error.detail : "Something went wrong. Please try again.";
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-[var(--radius-card)] border border-red-200 bg-red-50 p-4">
        <p className="text-danger">{message}</p>
        <button
          type="button"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          className="rounded-full bg-brand px-4 py-2 font-semibold text-brand-ink disabled:opacity-60"
        >
          {query.isFetching ? "Retrying…" : "Retry"}
        </button>
      </div>
    );
  }

  const data = query.data as T;
  if (isEmpty?.(data)) {
    return <div className="py-8 text-center text-muted">{empty ?? "Nothing here yet."}</div>;
  }
  return <>{children(data)}</>;
}
