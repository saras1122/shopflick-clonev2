/** Rendered now, wired to the cart in Phase 4. Until then it is disabled, so no half-working UI ships. */
export function AddToCartButton({ className = "", label = "Add to Cart" }: { className?: string; label?: string }) {
  return (
    <button
      type="button"
      disabled
      title="Available soon"
      className={`rounded-full border-2 border-black px-4 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {label}
    </button>
  );
}
