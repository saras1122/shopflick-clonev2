import { formatINR } from "@/lib/format";

/** Selling price, with the MRP struck through only when it is higher (F2-AC11). */
export function Price({
  sellingPrice,
  mrp,
  size = "md",
  tone = "plain",
}: {
  sellingPrice: number;
  mrp: number;
  size?: "md" | "lg";
  /** "offer": v1's blueviolet price on the home page cards (#37). */
  tone?: "plain" | "offer";
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span className="sr-only">Price </span>
      <span className={size === "lg" ? "text-3xl font-extrabold" : tone === "offer" ? "font-medium text-offer" : "font-bold"}>{formatINR(sellingPrice)}</span>
      {mrp > sellingPrice && (
        <span className={size === "lg" ? "text-xl text-muted" : tone === "offer" ? "text-slate-600" : "text-sm text-muted"}>
          <span className="sr-only">MRP </span>
          <s>{formatINR(mrp)}</s>
        </span>
      )}
    </p>
  );
}
