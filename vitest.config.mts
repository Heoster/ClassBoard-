import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  // The offline Android app is an independent project with its own lockfile.
  test: { include: ["tests/**/*.{test,spec}.?(c|m)[jt]s?(x)"] },
});
