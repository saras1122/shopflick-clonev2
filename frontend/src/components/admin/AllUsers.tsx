"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { QueryState } from "@/components/ui/QueryState";
import { isApiError } from "@/lib/api";
import { formatLongDate } from "@/lib/format";
import { ADMIN_USERS_PAGE_SIZE, useAdminUsers, useChangeRole, useSession } from "@/lib/queries";
import type { Role, UserDto } from "@/lib/types";

const SEARCH_DELAY_MS = 300;

/** `all-users` (F7-AC4…6): search, 20 per page, and a confirmed role change per row. */
export function AllUsers() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const page = Math.max(0, Number.parseInt(params.get("page") ?? "1", 10) - 1 || 0);
  const users = useAdminUsers(q, page);
  const me = useSession().data;
  const changeRole = useChangeRole();
  const [text, setText] = useState(q);
  const [pending, setPending] = useState<{ user: UserDto; role: Role } | null>(null);

  const go = (nextQ: string, nextPage: number) => {
    const next = new URLSearchParams();
    if (nextQ) next.set("q", nextQ);
    if (nextPage > 0) next.set("page", String(nextPage + 1));
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => go(text.trim(), 0), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the current URL
  }, [text, q]);

  const confirm = () => {
    if (!pending) return;
    const { user, role } = pending;
    changeRole.mutate(
      { id: user.id, role },
      {
        onSuccess: (updated) => {
          toast.success(`${updated.name} is now ${updated.role === "ADMIN" ? "an admin" : "a shopper"}`);
          setPending(null);
        },
        onError: (error) => {
          toast.error(isApiError(error) ? error.detail : "Could not change the role. Please try again.");
          setPending(null);
        },
      },
    );
  };

  const columns: Column<UserDto>[] = [
    { header: "Sr.", cell: (_, index) => page * ADMIN_USERS_PAGE_SIZE + index + 1, className: "w-12" },
    { header: "Name", cell: (user) => <span className="font-medium">{user.name}</span> },
    { header: "Email", cell: (user) => <span className="break-all">{user.email}</span> },
    {
      header: "Role",
      cell: (user) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${user.role === "ADMIN" ? "bg-ink text-white" : "bg-gray-100 text-ink"}`}
        >
          {user.role}
        </span>
      ),
    },
    { header: "Created date", cell: (user) => formatLongDate(user.createdAt) },
    {
      header: "Action",
      cell: (user) => {
        const role: Role = user.role === "ADMIN" ? "GENERAL" : "ADMIN";
        if (user.id === me?.id) return <span className="text-muted">You</span>;
        return (
          <button
            type="button"
            onClick={() => setPending({ user, role })}
            aria-label={`${role === "ADMIN" ? "Make admin" : "Make shopper"}: ${user.name}`}
            className="rounded-full border border-gray-300 px-3 py-1 font-semibold hover:bg-gray-100"
          >
            {role === "ADMIN" ? "Make admin" : "Make shopper"}
          </button>
        );
      },
    },
  ];

  return (
    <section aria-labelledby="all-users">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 id="all-users" className="font-v1 text-3xl text-heading">
          All users
        </h1>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            go(text.trim(), 0);
          }}
          className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200 sm:w-80"
        >
          <Search aria-hidden="true" size={18} className="text-muted" />
          <label htmlFor="user-search" className="sr-only">
            Search users by name or email
          </label>
          <input
            id="user-search"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search name or email"
            maxLength={100}
            className="w-full bg-transparent py-2 outline-none"
          />
        </form>
      </div>
      <QueryState
        query={users}
        label="users"
        isEmpty={(data) => data.items.length === 0}
        empty={q ? `No users match “${q}”.` : "No users yet."}
      >
        {(data) => (
          <>
            <DataTable caption="Users" columns={columns} rows={data.items} rowKey={(user) => user.id} />
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(next) => go(q, next)} label="Users pages" />
          </>
        )}
      </QueryState>
      <ConfirmDialog
        open={pending !== null}
        title="Change role?"
        message={
          pending
            ? pending.role === "ADMIN"
              ? `${pending.user.name} will get full access to the admin panel.`
              : `${pending.user.name} will lose access to the admin panel.`
            : ""
        }
        confirmLabel={pending?.role === "ADMIN" ? "Make admin" : "Make shopper"}
        cancelLabel="Cancel"
        pending={changeRole.isPending}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
