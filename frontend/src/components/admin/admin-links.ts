/**
 * The admin sidebar (UI_DESIGN §5). Phase 6 has users and products; Phase 7 adds orders and the
 * four analytics pages with their routes, so no link here ever leads to a missing page.
 */
export const ADMIN_LINK_GROUPS = [
  { label: "Users", links: [{ href: "/admin-panel/all-users", label: "All users" }] },
  { label: "Products", links: [{ href: "/admin-panel/all-products", label: "All products" }] },
] as const;
