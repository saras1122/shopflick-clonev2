import { vi } from "vitest";

/** Shared state for the next/navigation mock: `vi.mock("next/navigation", () => navigationMock)`. */
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export const searchParams = { current: new URLSearchParams() };
export const pathname = { current: "/" };
export const routeParams = { current: {} as Record<string, string> };

export const navigationMock = {
  useRouter: () => router,
  useSearchParams: () => searchParams.current,
  usePathname: () => pathname.current,
  useParams: () => routeParams.current,
};

export function resetNavigation(query = "", path = "/", params: Record<string, string> = {}) {
  Object.values(router).forEach((fn) => fn.mockReset());
  searchParams.current = new URLSearchParams(query);
  pathname.current = path;
  routeParams.current = params;
}
