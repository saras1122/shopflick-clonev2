import { vi } from "vitest";

/** Shared state for the next/navigation mock: `vi.mock("next/navigation", () => navigationMock)`. */
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export const searchParams = { current: new URLSearchParams() };

export const navigationMock = {
  useRouter: () => router,
  useSearchParams: () => searchParams.current,
  usePathname: () => "/",
};

export function resetNavigation(query = "") {
  Object.values(router).forEach((fn) => fn.mockReset());
  searchParams.current = new URLSearchParams(query);
}
