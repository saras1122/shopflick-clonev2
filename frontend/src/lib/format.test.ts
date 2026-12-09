import { describe, expect, it } from "vitest";
import { formatDate, formatINR } from "./format";

// TC-UI-13 (F3-AC14)
describe("formatINR", () => {
  it("uses Indian grouping, the rupee sign and two decimals", () => {
    expect(formatINR(1299)).toBe("₹1,299.00");
    expect(formatINR(1234567.5)).toBe("₹12,34,567.50");
    expect(formatINR(0)).toBe("₹0.00");
  });
});

describe("formatDate", () => {
  it("shows the business date in India", () => {
    expect(formatDate("2026-12-09T20:00:00Z")).toBe("10 Dec 2026");
  });
});
