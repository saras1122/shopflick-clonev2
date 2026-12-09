import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { QueryState, type QueryLike } from "./QueryState";

function query<T>(overrides: Partial<QueryLike<T>>): QueryLike<T> {
  return { status: "success", data: undefined, error: null, refetch: vi.fn(), ...overrides };
}

describe("QueryState", () => {
  it("shows a loading status while pending", () => {
    render(<QueryState query={query<string>({ status: "pending" })} label="products">{(d) => d}</QueryState>);
    expect(screen.getByRole("status", { name: "Loading products" })).toBeInTheDocument();
  });

  it("shows a custom loading skeleton", () => {
    render(<QueryState query={query<string>({ status: "pending" })} loading={<p>Skeleton</p>}>{(d) => d}</QueryState>);
    expect(screen.getByText("Skeleton")).toBeInTheDocument();
  });

  it("shows the problem detail and retries", async () => {
    const refetch = vi.fn();
    render(
      <QueryState query={query<string>({ status: "error", error: new ApiError(404, { detail: "Order not found" }), refetch })}>
        {(d) => d}
      </QueryState>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Order not found");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("shows a generic message for unknown errors and disables Retry while fetching", () => {
    render(
      <QueryState query={query<string>({ status: "error", error: new Error("x"), isFetching: true })}>{(d) => d}</QueryState>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong. Please try again.");
    expect(screen.getByRole("button", { name: "Retrying…" })).toBeDisabled();
  });

  it("shows the empty message", () => {
    render(
      <QueryState query={query<string[]>({ data: [] })} isEmpty={(d) => d.length === 0} empty="Your cart is empty">
        {(d) => d.join(",")}
      </QueryState>,
    );
    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
  });

  it("falls back to a default empty message", () => {
    render(<QueryState query={query<string[]>({ data: [] })} isEmpty={(d) => d.length === 0}>{(d) => d.join(",")}</QueryState>);
    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
  });

  it("renders the data", () => {
    render(<QueryState query={query<string[]>({ data: ["a", "b"] })} isEmpty={(d) => d.length === 0}>{(d) => d.join(",")}</QueryState>);
    expect(screen.getByText("a,b")).toBeInTheDocument();
  });
});
