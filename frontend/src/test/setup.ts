import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement } from "react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "./server";

// next/image needs Next's build-time image config; in tests a plain <img> shows the same src and alt.
// Static image imports are plain URL strings under Vite.
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const rest = { ...props };
    for (const key of ["fill", "priority", "unoptimized", "placeholder"]) delete rest[key];
    const src = props.src;
    return createElement("img", { ...rest, src: typeof src === "string" ? src : (src as { src: string }).src });
  },
}));

function clearCookies() {
  if (typeof document === "undefined") return;
  for (const part of document.cookie.split("; ")) {
    const name = part.split("=")[0];
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  clearCookies();
  // Tests that need media queries define window.matchMedia themselves.
  if (typeof window !== "undefined") Reflect.deleteProperty(window, "matchMedia");
});
afterAll(() => server.close());
