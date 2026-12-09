import Link from "next/link";
import { SessionNav } from "./SessionNav";

/** The black header with the ShopFlick wordmark and the session control. Search and cart arrive later. */
export function SiteHeader() {
  return (
    <header className="bg-header text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="font-display text-2xl font-bold tracking-wide text-brand">
          ShopFlick
        </Link>
        <SessionNav />
      </div>
    </header>
  );
}
