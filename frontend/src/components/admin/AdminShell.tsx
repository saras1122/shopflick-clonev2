"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { useSession } from "@/lib/queries";
import type { UserDto } from "@/lib/types";
import { ADMIN_LINK_GROUPS } from "./admin-links";

/**
 * The admin panel frame (F7-AC2, F7-AC3). Guests never get here (the proxy sends them to log in),
 * shoppers see "No access", admins get the sidebar, which is a drawer below `lg`. The server
 * checks the role again on every admin call.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const session = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (session.status === "pending") {
    return (
      <div role="status" aria-label="Loading admin panel" className="mx-auto max-w-7xl p-4">
        <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-gray-200" />
      </div>
    );
  }

  const user = session.data;
  if (!user) {
    return (
      <AdminMessage title="Please log in">
        <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-semibold text-ink underline">
          Log in
        </Link>{" "}
        with an admin account to open the admin panel.
      </AdminMessage>
    );
  }
  if (user.role !== "ADMIN") {
    return (
      <AdminMessage title="No access">
        The admin panel is for admins only.{" "}
        <Link href="/" className="font-semibold text-ink underline">
          Back to the shop
        </Link>
      </AdminMessage>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6">
      <aside aria-label="Admin" className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-4 rounded-[var(--radius-card)] border border-gray-200 bg-white p-4 shadow-sm">
          <AdminNav user={user} pathname={pathname} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 font-semibold lg:hidden"
        >
          <Menu aria-hidden="true" size={18} />
          Admin menu
        </button>
        <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Admin menu">
          <AdminNav user={user} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
        </Drawer>
        {children}
      </div>
    </div>
  );
}

function AdminNav({ user, pathname, onNavigate }: { user: UserDto; pathname: string; onNavigate?: () => void }) {
  return (
    <>
      <div className="mb-4 flex items-center gap-3 border-b border-gray-200 pb-4">
        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-brand-ink">
          {user.name.trim().charAt(0).toUpperCase() || "A"}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="text-sm font-semibold tracking-wide text-muted">ADMIN</p>
        </div>
      </div>
      <nav aria-label="Admin pages">
        {ADMIN_LINK_GROUPS.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">{group.label}</p>
            <ul>
              {group.links.map((link) => {
                const current = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      aria-current={current ? "page" : undefined}
                      className={`block rounded-lg px-3 py-2 font-medium hover:bg-gray-100 ${current ? "bg-gray-100 text-ink" : ""}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

function AdminMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-muted">{children}</p>
    </div>
  );
}
