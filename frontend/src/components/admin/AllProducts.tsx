"use client";

import { Plus, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PRIMARY_BUTTON, RISE, riseDelay } from "@/components/ui/surface";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Pagination } from "@/components/ui/Pagination";
import { QueryState } from "@/components/ui/QueryState";
import { isApiError } from "@/lib/api";
import { formatINR } from "@/lib/format";
import { useAdminProducts, useCategories, useSetArchived } from "@/lib/queries";
import type { AdminProductDto, AdminProductFilters } from "@/lib/types";
import { ProductFormDialog } from "./ProductFormDialog";

const SEARCH_DELAY_MS = 300;

function readFilters(params: URLSearchParams): AdminProductFilters {
  const archived = params.get("archived");
  return {
    q: params.get("q")?.trim() ?? "",
    category: params.get("category") ?? "",
    archived: archived === "true" || archived === "false" ? archived : "",
    page: Math.max(0, Number.parseInt(params.get("page") ?? "1", 10) - 1 || 0),
  };
}

/** `all-products` (F8-AC1…3, F8-AC9): every product, archived ones included, with filters and the form. */
export function AllProducts() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readFilters(new URLSearchParams(params.toString()));
  const products = useAdminProducts(filters);
  const categories = useCategories();
  const [text, setText] = useState(filters.q);
  const [editing, setEditing] = useState<AdminProductDto | "new" | null>(null);

  const go = (changes: Partial<AdminProductFilters>) => {
    const next = { ...filters, page: 0, ...changes };
    const query = new URLSearchParams();
    if (next.q) query.set("q", next.q);
    if (next.category) query.set("category", next.category);
    if (next.archived) query.set("archived", next.archived);
    if (next.page > 0) query.set("page", String(next.page + 1));
    const search = query.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (text.trim() === filters.q) return;
    const timer = setTimeout(() => go({ q: text.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the current URL
  }, [text, filters.q]);

  return (
    <section aria-labelledby="all-products">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 id="all-products" className="font-v1 text-3xl text-heading">
          All products
        </h1>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={PRIMARY_BUTTON}
        >
          <Plus aria-hidden="true" size={18} />
          Upload Product
        </button>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            go({ q: text.trim() });
          }}
          className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200"
        >
          <Search aria-hidden="true" size={18} className="text-muted" />
          <label htmlFor="product-search" className="sr-only">
            Search products by name or brand
          </label>
          <input
            id="product-search"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search name or brand"
            maxLength={100}
            className="w-full bg-transparent py-2 outline-none"
          />
        </form>
        <label className="flex flex-col gap-1 text-sm font-medium">
          <span className="sr-only">Category</span>
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(event) => go({ category: event.target.value })}
            className="rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200 py-2"
          >
            <option value="">All categories</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          <span className="sr-only">Status</span>
          <select
            aria-label="Status"
            value={filters.archived}
            onChange={(event) => go({ archived: event.target.value as AdminProductFilters["archived"] })}
            className="rounded-full border border-slate-300 bg-white px-3 shadow-sm transition-shadow focus-within:border-brand focus-within:ring-2 focus-within:ring-amber-200 py-2"
          >
            <option value="">Active and archived</option>
            <option value="false">Active only</option>
            <option value="true">Archived only</option>
          </select>
        </label>
      </div>
      <QueryState query={products} label="products" isEmpty={(data) => data.items.length === 0} empty="No products match these filters.">
        {(data) => (
          <>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Products">
              {data.items.map((product, index) => (
                <AdminProductCard key={product.id} product={product} index={index} onEdit={() => setEditing(product)} />
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => go({ page })} label="Products pages" />
          </>
        )}
      </QueryState>
      {editing !== null && (
        <ProductFormDialog product={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function AdminProductCard({ product, index, onEdit }: { product: AdminProductDto; index: number; onEdit: () => void }) {
  const setArchived = useSetArchived();
  const toggle = () =>
    setArchived.mutate(
      { id: product.id, archived: !product.archived },
      {
        onSuccess: (updated) => toast.success(updated.archived ? `${updated.name} is hidden from the shop` : `${updated.name} is back in the shop`),
        onError: (error) => toast.error(isApiError(error) ? error.detail : "Could not change the product. Please try again."),
      },
    );
  return (
    <li
      className={`group flex gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${RISE}`}
      style={riseDelay(index, 50)}
    >
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-tile">
        <ProductImage src={product.imageUrl} alt={product.name} sizes="96px" priority={index < 4} className="mix-blend-multiply transition-transform duration-500 group-hover:scale-110 motion-reduce:transition-none" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="line-clamp-2 font-semibold">{product.name}</h2>
        <p className="text-sm text-slate-600">
          {product.brand} · {product.category.label}
        </p>
        <p className="mt-1 font-semibold">{formatINR(product.sellingPrice)}</p>
        <p className="text-sm">
          Stock: <span className={product.stock === 0 ? "font-semibold text-danger" : ""}>{product.stock}</span>
          {product.archived && (
            <span className="ml-2 rounded-full bg-gray-800 px-2 py-0.5 text-xs font-semibold text-white">Archived</span>
          )}
        </p>
        <div className="mt-auto flex gap-2 pt-2">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit: ${product.name}`}
            className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={toggle}
            disabled={setArchived.isPending}
            aria-label={`${product.archived ? "Unarchive" : "Archive"}: ${product.name}`}
            className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-60"
          >
            {product.archived ? "Unarchive" : "Archive"}
          </button>
        </div>
      </div>
    </li>
  );
}
