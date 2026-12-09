import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function luminance(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

describe("blue and charcoal theme", () => {
  it("uses the same accessible blue for the app, viewer and product buttons", () => {
    const globals = readFileSync("app/globals.css", "utf8");
    const viewer = readFileSync("app/viewer.css", "utf8");
    const product = readFileSync("app/product.css", "utf8");
    expect(globals).toContain("--accent: #60a5fa;");
    expect(globals).toContain("--accent-on: #0b1c31;");
    expect(viewer).toContain("--v-accent: #60a5fa;");
    expect(viewer).toContain("--v-accent-on: #0b1c31;");
    expect(product).toContain("background: #60a5fa; color: #0b1c31;");
    expect((luminance("#60a5fa") + 0.05) / (luminance("#0b1c31") + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
