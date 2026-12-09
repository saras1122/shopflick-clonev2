/** The admin sidebar (UI_DESIGN §5): v1's paths and labels, with "Profit" now "Revenue Analysis" (F10-AC1). */
export const ADMIN_LINK_GROUPS = [
  { label: "Users", links: [{ href: "/admin-panel/all-users", label: "All users" }] },
  { label: "Products", links: [{ href: "/admin-panel/all-products", label: "All products" }] },
  { label: "Orders", links: [{ href: "/admin-panel/edit-productStatus", label: "Order status" }] },
  {
    label: "Analytics",
    links: [
      { href: "/admin-panel/charts", label: "Sales Analysis" },
      { href: "/admin-panel/delivery-analysis", label: "CityWise Analysis" },
      { href: "/admin-panel/category-analysis", label: "Category Analysis" },
      { href: "/admin-panel/profit", label: "Revenue Analysis" },
    ],
  },
] as const;
