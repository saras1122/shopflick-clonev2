import Link from "next/link";

/** v1's hexagon "S" mark and SHOPFLICK wordmark in the brand amber (F3-AC1). */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-1 text-brand hover:no-underline" aria-label="ShopFlick home">
      <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true" className="shrink-0">
        <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75Z" fill="currentColor" />
        <text x="12" y="16.6" textAnchor="middle" fontSize="12" fontWeight="800" fill="#000" fontFamily="var(--font-display)">
          S
        </text>
      </svg>
      <span className="font-display text-2xl font-extrabold tracking-[2px]">SHOPFLICK</span>
    </Link>
  );
}
