"use client";

import Link from "next/link";
import { CartBadge } from "@/components/cart/CartBadge";
import { useSession } from "@/lib/queries";
import { ADMIN_LINK, NAV_LINKS } from "./nav-links";

/**
 * The header links. ADMIN is rendered only for an admin session (F3-AC3); the server checks again.
 * CART carries the cart badge (F4-AC12).
 */
export function MainNav({ vertical = false, onNavigate }: { vertical?: boolean; onNavigate?: () => void }) {
  const session = useSession();
  const links = session.data?.role === "ADMIN" ? [...NAV_LINKS, ADMIN_LINK] : NAV_LINKS;
  return (
    <nav aria-label="Main">
      <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-6 lg:gap-10"}>
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              onClick={onNavigate}
              className={
                vertical
                  ? "block rounded px-3 py-3 font-semibold tracking-[2px] hover:bg-gray-100"
                  : "font-v1 font-bold tracking-[2px] text-white transition-colors hover:text-brand hover:no-underline"
              }
            >
              {link.label}
              {link.href === "/cart" && <CartBadge className="ml-1.5 align-middle" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
