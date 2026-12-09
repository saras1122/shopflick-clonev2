import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/server";
import { renderWithClient } from "@/test/utils";
import { AnalyticsView, pieSlices, toRows } from "./AnalyticsView";

const sales = (range: string, orders: number[]) => ({
  range,
  buckets: orders.map((count, index) => ({ label: `Day ${index + 1}`, orders: count, units: count * 2 })),
});

// TC-ANL-14 (F10-AC2, F10-AC7)
describe("AnalyticsView", () => {
  it("renders the charts and a data table, and refetches when the range changes", async () => {
    const ranges: string[] = [];
    server.use(
      http.get("*/api/admin/analytics/sales", ({ request }) => {
        const range = new URL(request.url).searchParams.get("range") ?? "";
        ranges.push(range);
        return HttpResponse.json(range === "7d" ? sales("7d", [1, 0, 2, 0, 0, 0, 3]) : sales("30d", [5]));
      }),
    );
    const user = userEvent.setup();
    const { container } = renderWithClient(<AnalyticsView kind="sales" title="Sales Analysis" description="Orders per period." />);
    const table = await screen.findByRole("table", { name: "Sales Analysis, Last 7 Days" });
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Period", "Orders", "Units"]);
    expect(within(table).getByRole("row", { name: "Day 7 3 6" })).toBeInTheDocument();
    expect(container.querySelectorAll("figure")).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Last 7 Days" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Last Month" }));
    expect(await screen.findByRole("table", { name: "Sales Analysis, Last Month" })).toBeInTheDocument();
    expect(ranges).toEqual(["7d", "30d"]);
    expect(screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
      "Last 7 Days",
      "Last Month",
      "Last Year",
      "Last 5 Years",
    ]);
  });

  it('says "No orders in this period" when every bucket is zero', async () => {
    server.use(http.get("*/api/admin/analytics/revenue", () => HttpResponse.json({ range: "7d", buckets: [{ label: "Mon", revenue: 0 }] })));
    renderWithClient(<AnalyticsView kind="revenue" title="Revenue Analysis" description="Subtotals." />);
    expect(await screen.findByText("No orders in this period")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("formats revenue in rupees in the table", async () => {
    server.use(http.get("*/api/admin/analytics/revenue", () => HttpResponse.json({ range: "7d", buckets: [{ label: "Mon", revenue: 129900.5 }] })));
    renderWithClient(<AnalyticsView kind="revenue" title="Revenue Analysis" description="Subtotals." />);
    await waitFor(() => expect(screen.getByRole("row", { name: /Mon/ })).toHaveTextContent("₹1,29,900.50"));
  });
});

describe("pieSlices", () => {
  it("keeps the largest six and folds the rest, the server's Other included, into one Other", () => {
    const rows = toRows({
      range: "7d",
      slices: ["a", "b", "c", "d", "e", "f", "g", "h", "Other"].map((label, index) => ({ label, orders: 10 - index })),
    });
    expect(pieSlices(rows, "orders")).toEqual([
      { label: "a", value: 10 },
      { label: "b", value: 9 },
      { label: "c", value: 8 },
      { label: "d", value: 7 },
      { label: "e", value: 6 },
      { label: "f", value: 5 },
      { label: "Other", value: 4 + 3 + 2 },
    ]);
  });

  it("drops empty slices and leaves seven or fewer alone", () => {
    const rows = toRows({ range: "7d", slices: [{ label: "x", units: 0 }, { label: "y", units: 2 }] });
    expect(pieSlices(rows, "units")).toEqual([{ label: "y", value: 2 }]);
  });
});
