import { ChartColumn, ChartPie, ClipboardList, IndianRupee, MapPin, Package, Users } from "lucide-react";

/** The admin sidebar (UI_DESIGN §5): v1's paths and labels, with "Profit" now "Revenue Analysis" (F10-AC1). */
export const ADMIN_LINK_GROUPS = [
  { label: "Users", links: [{ href: "/admin-panel/all-users", label: "All users", icon: Users }] },
  { label: "Products", links: [{ href: "/admin-panel/all-products", label: "All products", icon: Package }] },
  { label: "Orders", links: [{ href: "/admin-panel/edit-productStatus", label: "Order status", icon: ClipboardList }] },
  {
    label: "Analytics",
    links: [
      { href: "/admin-panel/charts", label: "Sales Analysis", icon: ChartColumn },
      { href: "/admin-panel/delivery-analysis", label: "CityWise Analysis", icon: MapPin },
      { href: "/admin-panel/category-analysis", label: "Category Analysis", icon: ChartPie },
      { href: "/admin-panel/profit", label: "Revenue Analysis", icon: IndianRupee },
    ],
  },
] as const;
