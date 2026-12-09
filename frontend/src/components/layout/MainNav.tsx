"use client";

import Link from "next/link";
import { useSession } from "@/lib/queries";
import { ADMIN_LINK, NAV_LINKS } from "./nav-links";

/** The header links. ADMIN is rendered only for an admin session (F3-AC3); the server checks again. */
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
                  : "tracking-[2px] text-white hover:text-brand"
              }
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
