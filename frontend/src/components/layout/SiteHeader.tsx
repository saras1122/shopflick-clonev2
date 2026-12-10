"use client";

import { Search, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { Suspense, useState } from "react";
import { CartBadge } from "@/components/cart/CartBadge";
import { WishlistLink } from "@/components/wishlist/WishlistLink";
import { Logo } from "./Logo";
import { MainNav } from "./MainNav";
import { MobileNav } from "./MobileNav";
import { SearchBox } from "./SearchBox";
import { SessionNav } from "./SessionNav";

/**
 * The fixed black header (UI_DESIGN §3, F3-AC1). Below 768 px the links move into a drawer and the
 * search box opens from an icon, and a cart icon carries the badge (F4-AC12). Signed-in users get a Wishlist
 * heart link (F13-AC12), which moves into the drawer on phones.
 */
export function SiteHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 bg-header text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-3 md:gap-6 md:px-6">
        <Suspense fallback={<span className="w-10 md:hidden" />}>
          <MobileNav />
        </Suspense>
        <Logo />
        <div className="hidden md:block">
          <MainNav />
        </div>
        <div className="ml-auto flex items-center gap-2 md:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            aria-controls="header-search"
            className="rounded p-2 hover:text-brand md:hidden"
          >
            <Search aria-hidden="true" size={22} />
          </button>
          <div
            id="header-search"
            className={`${searchOpen ? "absolute inset-x-0 top-16 flex bg-header p-3" : "hidden"} md:static md:flex md:w-64 md:p-0 lg:w-80`}
          >
            <Suspense fallback={<div className="h-9 w-full rounded-full border border-white/70" />}>
              <SearchBox autoFocus={searchOpen} />
            </Suspense>
          </div>
          <Link href="/cart" className="relative rounded p-2 hover:text-brand md:hidden">
            <ShoppingCart aria-hidden="true" size={22} />
            <span className="sr-only">Cart</span>
            <CartBadge className="absolute -right-1 -top-0.5" />
          </Link>
          <WishlistLink />
          <SessionNav />
        </div>
      </div>
    </header>
  );
}
