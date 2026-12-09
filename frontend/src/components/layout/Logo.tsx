import Link from "next/link";

/**
 * v1's hexagon "S" mark and SHOPFLICK wordmark in the brand amber (F3-AC1). The link's name comes
 * from its visible text plus a hidden " home", so the name contains what sighted users see (WCAG 2.5.3). Below 640 px only the mark shows, so the header fits a 360 px phone.
 */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-1 text-brand hover:no-underline">
      <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true" className="shrink-0">
        <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75Z" fill="currentColor" />
        <text x="12" y="16.6" textAnchor="middle" fontSize="12" fontWeight="800" fill="#000" fontFamily="var(--font-display)">
          S
        </text>
      </svg>
      <span className="sr-only font-display text-2xl font-extrabold uppercase tracking-[2px] sm:not-sr-only">ShopFlick</span>{" "}
      <span className="sr-only">home</span>
    </Link>
  );
}
