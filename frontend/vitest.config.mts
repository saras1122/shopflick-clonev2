import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/components/**"],
      exclude: ["**/*.test.{ts,tsx}"],
      reporter: ["text-summary", "html", "lcov"],
      // Quality gate (governing principles §4). Never lower it to make CI pass.
      thresholds: { lines: 70, statements: 70, functions: 70, branches: 70 },
    },
  },
});
