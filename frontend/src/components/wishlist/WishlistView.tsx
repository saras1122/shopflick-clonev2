"use client";

import { Heart, LogIn } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Pagination } from "@/components/ui/Pagination";
import { QueryState } from "@/components/ui/QueryState";
import { EmptyState, PageHeader, PRIMARY_BUTTON } from "@/components/ui/surface";
import { useSession, useWishlist } from "@/lib/queries";
import { WishlistRow } from "./WishlistRow";

function WishlistSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-xl bg-tile" />
      ))}
    </div>
  );
}

/** `?page=` is 1-based on screen and 0-based in the API; anything unreadable is the first page. */
function pageFrom(params: Pick<URLSearchParams, "get">): number {
  return Math.max(0, Number.parseInt(params.get("page") ?? "1", 10) - 1 || 0);
}

/** The wishlist page (F13-AC8): saved products with loading, empty and error states, paged in the URL. */
export function WishlistView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const page = pageFrom(params);
  const session = useSession();
  const wishlist = useWishlist(page);

  const go = (next: number) => {
    router.replace(next > 0 ? `${pathname}?page=${next + 1}` : pathname, { scroll: false });
  };

  // The last item on a later page was removed (or moved): go back one page.
  const emptyLaterPage = page > 0 && wishlist.data !== undefined && !wishlist.isPlaceholderData && wishlist.data.items.length === 0;
  useEffect(() => {
    if (emptyLaterPage) go(page - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the current URL
  }, [emptyLaterPage, page]);

  if (session.status === "error") {
    return (
      <Page>
        <QueryState query={session} label="your session" loading={<WishlistSkeleton />}>
          {() => null}
        </QueryState>
      </Page>
    );
  }
  if (session.status === "success" && !session.data) {
    return (
      <Page>
        <div role="status">
          <EmptyState icon={LogIn} title="Please log in to see your wishlist">
            <Link href="/login?next=%2Fwishlist" className={PRIMARY_BUTTON}>
              Log in
            </Link>
          </EmptyState>
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <QueryState
        query={wishlist}
        label="your wishlist"
        loading={<WishlistSkeleton />}
        isEmpty={(data) => data.items.length === 0 && page === 0}
        empty={
          <EmptyState icon={Heart} title="Your wishlist is empty">
            <Link href="/product-category" className={PRIMARY_BUTTON}>
              Shop now
            </Link>
          </EmptyState>
        }
      >
        {(data) => (
          <>
            <ul aria-label="Wishlist items" className="space-y-4">
              {data.items.map((item, index) => (
                <WishlistRow key={item.product.id} item={item} index={index} />
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={go} label="Wishlist pages" />
          </>
        )}
      </QueryState>
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        <PageHeader title="Wishlist" back={{ href: "/product-category", label: "Continue shopping" }} />
        {children}
      </div>
    </div>
  );
}
