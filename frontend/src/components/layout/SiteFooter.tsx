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
    // v1's spacing and type (#37): small brand lines, then columns with 1.3 rem headings and 1.1 rem links.
    <footer className="mt-auto bg-header px-6 py-16 text-white md:px-24">
      <div>
        <p>{brand.name}</p>
        <p>{brand.tagline}</p>
      </div>
      <div className="flex flex-wrap justify-between gap-x-16 gap-y-4 pt-8">
        {COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h2 className="pb-3 pt-4 text-[1.3rem]">{column.heading}</h2>
            <ul>
              {column.links.map(({ href, label, icon: Icon }) => (
                <li key={label} className="pb-1.5">
                  <Link href={href} className="inline-flex items-center gap-2 text-[1.1rem] text-[#fafafa] hover:text-purple-400">
                    <Icon aria-hidden="true" size={16} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
