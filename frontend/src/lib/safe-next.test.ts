import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

// TC-AUTH-20 (F1-AC15)
describe("safeNext", () => {
  it.each(["/cart", "/history/all?tab=past", "/admin-panel/all-products"])("keeps %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });

  it.each([null, undefined, "", "//evil.com", "https://evil.com", "/\\evil.com", "evil", "/\tevil", "javascript:alert(1)"])(
    "sends %s home",
    (value) => {
      expect(safeNext(value)).toBe("/");
    },
  );
});
