import { categoryHref } from "@/lib/browse-params";

/** The header links (F3-AC1…3). SHOES goes to the shoe category; v1 sent it to the admin panel (P-03). */
export const NAV_LINKS = [
  { href: "/", label: "HOME" },
  { href: "/history", label: "ORDERS" },
  { href: "/cart", label: "CART" },
  { href: categoryHref("shoes"), label: "SHOES" },
] as const;

export const ADMIN_LINK = { href: "/admin-panel", label: "ADMIN" } as const;
