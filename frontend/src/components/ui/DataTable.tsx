import type { ReactNode } from "react";

export type Column<T> = { header: string; cell: (row: T, index: number) => ReactNode; className?: string };

type Props<T> = { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string | number };

/** A plain, scrollable data table for admin lists (UI_DESIGN §4). The caption names it for screen readers. */
export function DataTable<T>({ caption, columns, rows, rowKey }: Props<T>) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-gray-200 bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col" className={`px-4 py-3 font-semibold ${column.className ?? ""}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row)} className="border-t border-gray-100">
              {columns.map((column) => (
                <td key={column.header} className={`px-4 py-3 align-middle ${column.className ?? ""}`}>
                  {column.cell(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
