"use client";

type Props = { page: number; totalPages: number; onChange: (page: number) => void; label: string };

/** Previous / next with "Page n of m" (pages are 0-based in the API, 1-based on screen). */
export function Pagination({ page, totalPages, onChange, label }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 0}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
      >
        Previous
      </button>
      <span aria-live="polite" className="text-sm text-slate-600">
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page + 1 >= totalPages}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
      >
        Next
      </button>
    </nav>
  );
}
