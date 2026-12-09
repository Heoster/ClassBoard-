import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = join(process.cwd(), "public");

describe("app branding", () => {
  it("ships correctly sized PNG icons declared in the manifest", () => {
    const manifest = JSON.parse(readFileSync(join(publicDir, "manifest.json"), "utf8"));
    expect(manifest.name).toBe("CODEEX Studio");
    // Keep the old implicit /viewer identity while changing the launch URL.
    expect(manifest.id).toBe("/viewer");
    expect(manifest.start_url).toBe("/");
    expect(manifest.shortcuts.find((item: { short_name: string }) => item.short_name === "New").url).toBe("/viewer?local=1");
    for (const icon of manifest.icons) {
      const bytes = readFileSync(join(publicDir, icon.src));
      expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      const [width, height] = icon.sizes.split("x").map(Number);
      expect(bytes.readUInt32BE(16)).toBe(width);
      expect(bytes.readUInt32BE(20)).toBe(height);
    }
  });
});
