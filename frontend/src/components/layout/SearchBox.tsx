"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DEFAULT_BROWSE, readBrowse, searchHref } from "@/lib/browse-params";

export const SEARCH_DEBOUNCE_MS = 300;
const BROWSE_PATHS = ["/search", "/product-category"];

/**
 * The header search (F2-AC9). Typing goes to `/search?q=…` 300 ms after the last keystroke, keeping
 * the page's category, price and stock filters and sort (F14-AC6). It never navigates on its own
 * when it mounts, so Back from a product returns to the results (Phase 3 risk 2). The URL stays the
 * single source of truth.
 */
export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = pathname === "/search" ? (params.get("q") ?? "") : "";

  const [value, setValue] = useState(urlQuery);
  const [pending, setPending] = useState(false);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Follow the URL (Back, Forward, links) unless the user is in the middle of typing.
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    if (!pending) setValue(urlQuery);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function navigate(text: string) {
    const current = BROWSE_PATHS.includes(pathname) ? readBrowse(params) : DEFAULT_BROWSE;
    const href = searchHref({ ...current, q: text.trim() });
    if (pathname === "/search") {
      router.replace(href);
    } else {
      router.push(href);
    }
  }

  function onChange(text: string) {
    setValue(text);
    setPending(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setPending(false);
      navigate(text);
    }, SEARCH_DEBOUNCE_MS);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    clearTimeout(timer.current);
    setPending(false);
    navigate(value);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="flex w-full items-center rounded-full border border-white/70 bg-black pl-4 focus-within:border-brand">
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <input
        id="site-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search here..."
        autoComplete="off"
        autoFocus={autoFocus}
        maxLength={100}
        className="min-w-0 flex-1 bg-transparent py-1.5 text-white placeholder:text-gray-400 focus:outline-none"
      />
      <button type="submit" aria-label="Search" className="flex h-9 w-12 items-center justify-center rounded-r-full bg-brand text-brand-ink">
        <Search aria-hidden="true" size={18} />
      </button>
    </form>
  );
}
