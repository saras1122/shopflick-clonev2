"use client";

import { ChevronRight, CircleCheck, FileText } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { NotFoundView } from "@/components/ui/NotFoundView";
import { Reveal } from "@/components/home/Reveal";
import { QueryState } from "@/components/ui/QueryState";
import { CARD, CardHeading, RISE, riseDelay } from "@/components/ui/surface";
import { headings } from "@/content/marketing";
import { isApiError } from "@/lib/api";
import { categoryHref } from "@/lib/browse-params";
import { useProduct, useRecommendations } from "@/lib/queries";
import type { ProductDetailDto } from "@/lib/types";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { AddToCartButton, BuyButton } from "./AddToCartButton";
import { DeliveryOptions } from "./DeliveryOptions";
import { Price } from "./Price";
import { ProductGallery } from "./ProductGallery";
import { ProductScroller } from "./ProductScroller";

/** `/product/[id]` (F2-AC12…16, F2-AC19). An unknown or archived product shows the 404 view. */
export function ProductView() {
  const { id } = useParams<{ id: string }>();
  const product = useProduct(id);

  if (product.isError && isApiError(product.error) && product.error.status === 404) {
    return <NotFoundView title="Product not found" message="This product does not exist or is no longer sold." />;
  }

  return (
    <div className="overflow-x-clip bg-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
        <QueryState query={product} label="product" loading={<ProductSkeleton />}>
          {(p) => <ProductInfo product={p} />}
        </QueryState>
        {product.isSuccess && <Recommendations id={id} />}
      </div>
    </div>
  );
}

/** Whole-percent saving, for display only: both prices come from the server (#43). */
export function discountPercent(sellingPrice: number, mrp: number): number {
  return mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
}

function Breadcrumb({ product }: { product: ProductDetailDto }) {
  return (
    <nav aria-label="Breadcrumb" className={`mb-5 text-sm ${RISE}`}>
      <ol className="flex flex-wrap items-center gap-1 text-slate-600">
        <li>
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={14} />
        </li>
        <li>
          <Link href={categoryHref(product.category.slug)} className="capitalize hover:text-ink">
            {product.category.label}
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={14} />
        </li>
        <li aria-current="page" className="line-clamp-1 max-w-[16rem] font-medium text-ink">
          {product.name}
        </li>
      </ol>
    </nav>
  );
}

/**
 * The product (#43): the gallery slides in from the left and the details from the right, their
 * blocks rising in one after another; reduced motion turns all of it off.
 */
function ProductInfo({ product }: { product: ProductDetailDto }) {
  const off = discountPercent(product.sellingPrice, product.mrp);
  let step = 0;
  return (
    <>
      <Breadcrumb product={product} />
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Reveal effect="fade-right" className={`${CARD} lg:sticky lg:top-24`}>
          <ProductGallery images={product.images} name={product.name} />
        </Reveal>
        <Reveal effect="fade-left" className="flex flex-col gap-5">
          <div className={CARD}>
            <div className={RISE} style={riseDelay(++step)}>
              <p className="w-fit rounded-full bg-red-100 px-3 py-0.5 text-sm font-medium text-danger">{product.brand}</p>
            </div>
            <h1 className={`mt-3 font-v1 text-3xl leading-tight text-heading lg:text-4xl ${RISE}`} style={riseDelay(++step)}>
              {product.name}
            </h1>
            <div className={`mt-4 flex flex-wrap items-center gap-3 ${RISE}`} style={riseDelay(++step)}>
              <Price sellingPrice={product.sellingPrice} mrp={product.mrp} size="lg" />
              {off > 0 && <span className="rounded-md bg-green-100 px-2 py-1 text-sm font-semibold text-green-800">{off}% off</span>}
            </div>
            <p className="mt-1 text-sm text-slate-600">Inclusive of all taxes</p>
            <div className={`mt-4 ${RISE}`} style={riseDelay(++step)}>
              {product.inStock ? (
                <p className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-sm font-medium text-green-800">
                  <CircleCheck aria-hidden="true" size={16} />
                  In stock
                </p>
              ) : (
                <p className="text-lg font-bold text-danger">Not Available</p>
              )}
            </div>
            {/* Out-of-stock products can still be saved (F13-AC3), so the heart is always here. */}
            <div className={`mt-6 flex items-center gap-3 ${RISE}`} style={riseDelay(++step)}>
              {product.inStock && (
                <div className="grid flex-1 grid-cols-2 gap-3">
                  <AddToCartButton productId={product.id} variant="secondary" />
                  <BuyButton productId={product.id} />
                </div>
              )}
              <WishlistButton productId={product.id} productName={product.name} variant="outline" />
            </div>
          </div>
          <div className={`${CARD} ${RISE}`} style={riseDelay(++step)}>
            <DeliveryOptions />
          </div>
          <section aria-labelledby="description" className={`${CARD} ${RISE}`} style={riseDelay(++step)}>
            <CardHeading id="description" icon={FileText}>
              Description
            </CardHeading>
            {/* Plain text only: the description is never rendered as HTML (F2-AC13). */}
            <p className="whitespace-pre-line leading-relaxed text-slate-700">{product.description || "No description provided."}</p>
          </section>
        </Reveal>
      </div>
    </>
  );
}

function Recommendations({ id }: { id: string }) {
  const recommendations = useRecommendations(id);
  return (
    <Reveal>
      <section aria-labelledby="recommended" className="mt-14">
        <h2 id="recommended" className="mb-5 font-v1 text-3xl text-heading">
          {headings.recommended}
        </h2>
        <ProductScroller label={headings.recommended} query={recommendations} empty="No similar products yet." />
      </section>
    </Reveal>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-2">
      <div className="aspect-square rounded-xl bg-tile" />
      <div className="space-y-4">
        <div className="h-5 w-24 rounded-full bg-gray-200" />
        <div className="h-8 w-full rounded bg-gray-200" />
        <div className="h-8 w-1/2 rounded bg-gray-200" />
        <div className="h-10 w-full rounded bg-gray-200" />
      </div>
    </div>
  );
}
