import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import { makeQueryClient, shouldRetry } from "./query-client";

describe("shouldRetry", () => {
  it("never retries client errors", () => {
    expect(shouldRetry(0, new ApiError(404, {}))).toBe(false);
    expect(shouldRetry(0, new ApiError(401, {}))).toBe(false);
  });

  it("retries network and server errors twice", () => {
    expect(shouldRetry(0, new ApiError(0, {}))).toBe(true);
    expect(shouldRetry(1, new ApiError(503, {}))).toBe(true);
    expect(shouldRetry(2, new ApiError(503, {}))).toBe(false);
    expect(shouldRetry(0, new Error("boom"))).toBe(true);
  });

  it("is the default for queries; mutations never retry", () => {
    const client = makeQueryClient();
    expect(client.getDefaultOptions().queries?.retry).toBe(shouldRetry);
    expect(client.getDefaultOptions().mutations?.retry).toBe(false);
  });
});
