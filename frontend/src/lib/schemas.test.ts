import { describe, expect, it } from "vitest";
import { loginSchema, priceFilterSchema, signUpSchema, utf8Length } from "./schemas";

const valid = { name: "Asha", email: " Asha@Example.com ", password: "Password1", confirmPassword: "Password1" };

function fieldErrors(input: object) {
  const result = signUpSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
}

describe("signUpSchema", () => {
  it("accepts a valid sign-up and trims the email", () => {
    const result = signUpSchema.parse(valid);
    expect(result.email).toBe("Asha@Example.com");
  });

  it("mirrors the server rules", () => {
    expect(fieldErrors({ ...valid, name: "   " })).toContain("name");
    expect(fieldErrors({ ...valid, name: "n".repeat(101) })).toContain("name");
    expect(fieldErrors({ ...valid, email: "nope" })).toContain("email");
    expect(fieldErrors({ ...valid, password: "Short1", confirmPassword: "Short1" })).toContain("password");
    const hindi = "अ".repeat(25);
    expect(fieldErrors({ ...valid, password: hindi, confirmPassword: hindi })).toContain("password");
    expect(fieldErrors({ ...valid, confirmPassword: "Password2" })).toEqual(["confirmPassword"]);
  });

  it("counts UTF-8 bytes", () => {
    expect(utf8Length("abc")).toBe(3);
    expect(utf8Length("अ")).toBe(3);
  });
});

describe("loginSchema", () => {
  it("needs both fields", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.c", password: "x" }).success).toBe(true);
  });
});

// TC-CAT-31: the price filter form uses the server's C2 rules (F14-AC4, F14-AC5).
describe("priceFilterSchema", () => {
  const errorPaths = (min: string, max: string) => {
    const result = priceFilterSchema.safeParse({ min, max });
    return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
  };

  it("accepts empty, one-sided and equal bounds and trims them", () => {
    expect(priceFilterSchema.parse({ min: " 500 ", max: "" })).toEqual({ min: "500", max: "" });
    expect(errorPaths("", "")).toEqual([]);
    expect(errorPaths("500", "500.00")).toEqual([]);
    expect(errorPaths("0", "9999999999.99")).toEqual([]);
  });

  it("rejects bad numbers on their own field and min > max on max", () => {
    expect(errorPaths("abc", "")).toEqual(["min"]);
    expect(errorPaths("-1", "")).toEqual(["min"]);
    expect(errorPaths("", "1.234")).toEqual(["max"]);
    expect(errorPaths("", "10000000000")).toEqual(["max"]);
    expect(errorPaths("500.01", "500")).toEqual(["max"]);
  });
});
