"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { NotFoundView } from "@/components/ui/NotFoundView";
import { QueryState } from "@/components/ui/QueryState";
import { headings } from "@/content/marketing";
import { isApiError } from "@/lib/api";
import { categoryHref } from "@/lib/browse-params";
import { useProduct, useRecommendations } from "@/lib/queries";
import type { ProductDetailDto } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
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
    <div className="mx-auto max-w-7xl px-3 py-6 md:px-6">
      <QueryState query={product} label="product" loading={<ProductSkeleton />}>
        {(p) => <ProductInfo product={p} />}
      </QueryState>
      {product.isSuccess && <Recommendations id={id} />}
    </div>
  );
}

function ProductInfo({ product }: { product: ProductDetailDto }) {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <ProductGallery images={product.images} name={product.name} />
      <div className="flex flex-col gap-3">
        <p className="w-fit rounded-full bg-red-100 px-3 py-0.5 text-sm font-medium text-danger">{product.brand}</p>
        <h1 className="font-display text-2xl font-bold lg:text-4xl">{product.name}</h1>
        <p>
          <Link href={categoryHref(product.category.slug)} className="capitalize text-muted">
            {product.category.label}
          </Link>
        </p>
        <hr className="border-gray-200" />
        <Price sellingPrice={product.sellingPrice} mrp={product.mrp} size="lg" />
        {!product.inStock && <p className="text-lg font-bold text-danger">Not Available</p>}
        <div className="grid grid-cols-2 gap-3">
          <AddToCartButton className="py-2" />
          <button
            type="button"
            disabled
            title={product.inStock ? "Available soon" : "Not available"}
            className="rounded-full bg-black px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Buy
          </button>
        </div>
        <hr className="border-gray-200" />
        <DeliveryOptions />
        <hr className="border-gray-200" />
        <section aria-labelledby="description">
          <h2 id="description" className="mb-2 font-medium text-muted">
            Description
          </h2>
          {/* Plain text only: the description is never rendered as HTML (F2-AC13). */}
          <p className="whitespace-pre-line">{product.description || "No description provided."}</p>
        </section>
      </div>
    </div>
  );
}

function Recommendations({ id }: { id: string }) {
  const recommendations = useRecommendations(id);
  return (
    <section aria-labelledby="recommended" className="mt-12">
      <h2 id="recommended" className="mb-4 font-display text-2xl font-bold">
        {headings.recommended}
      </h2>
      <ProductScroller label={headings.recommended} query={recommendations} empty="No similar products yet." />
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 md:grid-cols-2">
      <div className="aspect-square bg-gray-200" />
      <div className="space-y-4">
        <div className="h-5 w-24 rounded-full bg-gray-200" />
        <div className="h-8 w-full rounded bg-gray-200" />
        <div className="h-8 w-1/2 rounded bg-gray-200" />
        <div className="h-10 w-full rounded bg-gray-200" />
      </div>
    </div>
  );
}
