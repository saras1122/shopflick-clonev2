"use client";

import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CARD, RISE, riseDelay } from "@/components/ui/surface";
import { QueryState } from "@/components/ui/QueryState";
import { formatINR } from "@/lib/format";
import { useAnalytics } from "@/lib/queries";
import type { AnalyticsDto, AnalyticsKind, AnalyticsRange } from "@/lib/types";

/** F10-AC2: v1's range labels. */
export const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last Month" },
  { value: "12m", label: "Last Year" },
  { value: "5y", label: "Last 5 Years" },
];

// The charts are aria-hidden (the table carries the numbers), so Recharts' keyboard layer is turned off:
// focusable content inside aria-hidden fails WCAG 4.1.2 (axe aria-hidden-focus).

/** Categorical slots in fixed order (validated for colour-blind separation); "Other" is always grey. */
const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2"];
const OTHER_COLOR = "#9ca3af";
const SURFACE = "#ffffff";
const AXIS = "#4b5563";
const GRID = "#e5e7eb";

type Series = { key: string; name: string; money?: boolean };
export type Row = { label: string; values: Record<string, number> };

const SERIES_BY_KIND: Record<AnalyticsKind, [Series, ...Series[]]> = {
  sales: [
    { key: "orders", name: "Orders" },
    { key: "units", name: "Units" },
  ],
  cities: [{ key: "orders", name: "Orders" }],
  categories: [{ key: "units", name: "Units" }],
  revenue: [{ key: "revenue", name: "Revenue", money: true }],
};

const FIRST_COLUMN: Record<AnalyticsKind, string> = { sales: "Period", cities: "City", categories: "Category", revenue: "Period" };

/** Turns any of the four responses into rows of numbers. */
export function toRows(dto: AnalyticsDto): Row[] {
  const entries: Record<string, unknown>[] = "buckets" in dto ? dto.buckets : dto.slices;
  return entries.map(({ label, ...rest }) => ({
    label: String(label),
    values: Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, Number(value)])),
  }));
}

/** The pie shows at most 7 slices, largest first; the rest fold into "Other" (the table keeps every row). */
export function pieSlices(rows: Row[], key: string): { label: string; value: number }[] {
  const nonZero = rows.map((row) => ({ label: row.label, value: row.values[key] ?? 0 })).filter((slice) => slice.value > 0);
  nonZero.sort((a, b) => b.value - a.value);
  if (nonZero.length <= SERIES.length) return nonZero;
  const kept = nonZero.slice(0, SERIES.length - 1);
  const rest = nonZero.slice(SERIES.length - 1).reduce((sum, slice) => sum + slice.value, 0);
  const other = kept.find((slice) => slice.label === "Other");
  if (other) other.value += rest;
  else kept.push({ label: "Other", value: rest });
  return kept;
}

type Props = { kind: AnalyticsKind; title: string; description: string };

/** One analytics view (F10-AC1…7): range radios, a pie, a bar chart and a data table for screen readers. */
export function AnalyticsView({ kind, title, description }: Props) {
  const [range, setRange] = useState<AnalyticsRange>("7d");
  const query = useAnalytics(kind, range);
  const headingId = useId();
  const series = SERIES_BY_KIND[kind];
  const format = (value: number, s: Series) => (s.money ? formatINR(value) : value.toLocaleString("en-IN"));

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div>
        <h1 id={headingId} className="font-v1 text-3xl text-heading">
          {title}
        </h1>
        <p className="text-slate-600">{description}</p>
      </div>
      <fieldset className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <legend className="sr-only">Period</legend>
        {RANGES.map((option) => (
          <label
            key={option.value}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 ${
              range === option.value ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
            }`}
          >
            <input
              type="radio"
              name={`${kind}-range`}
              value={option.value}
              checked={range === option.value}
              onChange={() => setRange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <QueryState
        query={query}
        label={title.toLowerCase()}
        isEmpty={(dto) => toRows(dto).every((row) => series.every((s) => !row.values[s.key]))}
        empty="No orders in this period"
      >
        {(dto) => {
          const rows = toRows(dto);
          const main = series[0];
          const slices = pieSlices(rows, main.key);
          const bars = rows.map((row) => ({ label: row.label, ...row.values }));
          return (
            <div aria-busy={query.isFetching} className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <figure className={`${CARD} p-5 ${RISE}`} aria-hidden="true">
                  <figcaption className="mb-3 text-sm font-semibold text-ink">{main.name}: share</figcaption>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart accessibilityLayer={false}>
                      <Pie rootTabIndex={-1} data={slices} dataKey="value" nameKey="label" innerRadius="45%" outerRadius="80%" stroke={SURFACE} strokeWidth={2} isAnimationActive={false}>
                        {slices.map((slice, index) => (
                          <Cell key={slice.label} fill={slice.label === "Other" ? OTHER_COLOR : SERIES[index % SERIES.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => format(Number(value), main)} />
                      <Legend wrapperStyle={{ fontSize: 12, color: AXIS }} />
                    </PieChart>
                  </ResponsiveContainer>
                </figure>
                <figure className={`${CARD} p-5 ${RISE}`} style={riseDelay(2)} aria-hidden="true">
                  <figcaption className="mb-3 text-sm font-semibold text-ink">{series.map((s) => s.name).join(" and ")}</figcaption>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={bars} barGap={2} accessibilityLayer={false}>
                      <CartesianGrid vertical={false} stroke={GRID} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: AXIS }} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" />
                      <YAxis
                        tick={{ fontSize: 12, fill: AXIS }}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        width={main.money ? 80 : 40}
                        tickFormatter={(value: number) => format(value, main)}
                      />
                      <Tooltip cursor={{ fill: "#f3f4f6" }} formatter={(value, _name, item) => format(Number(value), series.find((s) => s.key === item.dataKey) ?? main)} />
                      {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: AXIS }} />}
                      {series.map((s, index) => (
                        <Bar key={s.key} dataKey={s.key} name={s.name} fill={SERIES[index % SERIES.length]} radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </figure>
              </div>
              <table className="sr-only">
                <caption>
                  {title}, {RANGES.find((option) => option.value === range)?.label}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{FIRST_COLUMN[kind]}</th>
                    {series.map((s) => (
                      <th key={s.key} scope="col">
                        {s.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {series.map((s) => (
                        <td key={s.key}>{format(row.values[s.key] ?? 0, s)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }}
      </QueryState>
    </section>
  );
}
