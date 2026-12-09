import { House, Package, ShoppingCart, Store, User, Footprints } from "lucide-react";
import Link from "next/link";
import { brand } from "@/content/marketing";
import { categoryHref } from "@/lib/browse-params";

/**
 * v1's footer brand text and columns (F3-AC5). v1's links all pointed at "/" and its social icons
 * went nowhere, so every link here goes to a real page.
 */
const COLUMNS = [
  {
    heading: "Shop",
    links: [
      { href: "/", label: "Home", icon: House },
      { href: "/product-category", label: "All products", icon: Store },
      { href: categoryHref("shoes"), label: "Shoes", icon: Footprints },
    ],
  },
  {
    heading: "Account",
    links: [
      { href: "/cart", label: "Cart", icon: ShoppingCart },
      { href: "/history", label: "Orders", icon: Package },
      { href: "/login", label: "Sign in", icon: User },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-header text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 md:px-6">
        <div>
          <p className="font-display text-3xl font-bold text-white">{brand.name}</p>
          <p className="mt-2">{brand.tagline}</p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h2 className="mb-3 font-display text-lg font-bold text-white">{column.heading}</h2>
            <ul className="space-y-2">
              {column.links.map(({ href, label, icon: Icon }) => (
                <li key={label}>
                  <Link href={href} className="inline-flex items-center gap-2 hover:text-brand">
                    <Icon aria-hidden="true" size={16} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="border-t border-white/10 py-4 text-center text-sm">© {brand.name}</p>
    </footer>
  );
}
