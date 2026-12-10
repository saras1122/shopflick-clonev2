"use client";

import { Lock, LogIn, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState, RISE } from "@/components/ui/surface";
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
        <div className="h-40 animate-pulse rounded-xl bg-tile" />
      </div>
    );
  }

  const user = session.data;
  if (!user) {
    return (
      <AdminMessage title="Please log in" icon={LogIn}>
        <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-semibold text-ink underline">
          Log in
        </Link>{" "}
        with an admin account to open the admin panel.
      </AdminMessage>
    );
  }
  if (user.role !== "ADMIN") {
    return (
      <AdminMessage title="No access" icon={Lock}>
        The admin panel is for admins only.{" "}
        <Link href="/" className="font-semibold text-ink underline">
          Back to the shop
        </Link>
      </AdminMessage>
    );
  }

  return (
    // #45: slate page, dark sidebar card like the header, and the content rising in on every page change.
    <div className="flex-1 bg-slate-100">
      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6">
        <aside aria-label="Admin" className="hidden w-64 shrink-0 lg:block">
          <div className={`sticky top-20 rounded-xl bg-header p-4 text-gray-300 shadow-lg ${RISE}`}>
            <AdminNav user={user} pathname={pathname} />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="mb-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold shadow-sm lg:hidden"
          >
            <Menu aria-hidden="true" size={18} />
            Admin menu
          </button>
          <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Admin menu">
            <div className="-m-4 min-h-full bg-header p-4 text-gray-300">
              <AdminNav user={user} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
            </div>
          </Drawer>
          <div key={pathname} className={RISE}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminNav({ user, pathname, onNavigate }: { user: UserDto; pathname: string; onNavigate?: () => void }) {
  return (
    <>
      <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand font-v1 text-lg font-bold text-brand-ink ring-4 ring-brand/20"
        >
          {user.name.trim().charAt(0).toUpperCase() || "A"}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{user.name}</p>
          <p className="mt-0.5 w-fit rounded bg-brand/15 px-1.5 text-xs font-semibold tracking-wide text-brand">ADMIN</p>
        </div>
      </div>
      <nav aria-label="Admin pages">
        {ADMIN_LINK_GROUPS.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">{group.label}</p>
            <ul>
              {group.links.map((link) => {
                const current = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      aria-current={current ? "page" : undefined}
                      data-current={current ? "true" : undefined}
                      className={`group flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors duration-200 hover:bg-white/10 hover:text-white hover:no-underline ${
                        current ? "bg-brand text-brand-ink shadow-sm hover:bg-brand hover:text-brand-ink" : ""
                      }`}
                    >
                      <link.icon
                        aria-hidden="true"
                        size={18}
                        className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                      />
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

function AdminMessage({ title, icon, children }: { title: string; icon: typeof Lock; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <EmptyState icon={icon}>
        <h1 className="font-v1 text-3xl text-heading">{title}</h1>
        <p className="text-muted">{children}</p>
      </EmptyState>
    </div>
  );
}
