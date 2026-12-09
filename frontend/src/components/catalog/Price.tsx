import { formatINR } from "@/lib/format";

/** Selling price, with the MRP struck through only when it is higher (F2-AC11). */
export function Price({ sellingPrice, mrp, size = "md" }: { sellingPrice: number; mrp: number; size?: "md" | "lg" }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span className="sr-only">Price </span>
      <span className={size === "lg" ? "text-3xl font-extrabold" : "font-bold"}>{formatINR(sellingPrice)}</span>
      {mrp > sellingPrice && (
        <span className={size === "lg" ? "text-xl text-muted" : "text-sm text-muted"}>
          <span className="sr-only">MRP </span>
          <s>{formatINR(mrp)}</s>
        </span>
      )}
    </p>
  );
}
