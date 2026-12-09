import { describe, expect, it } from "vitest";
import { safeAuthRedirect } from "../lib/auth-redirect";

describe("safe post-auth redirect", () => {
  it("preserves local routes and their query strings", () => {
    expect(safeAuthRedirect("/viewer?doc=123")).toBe("/viewer?doc=123");
    expect(safeAuthRedirect("/documents")).toBe("/documents");
  });
  it("rejects external URLs, scripts, backslash tricks and sign-in loops", () => {
    for (const value of [null, "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/sign-in", "/\n/evil.example"]) {
      expect(safeAuthRedirect(value)).toBe("/dashboard");
    }
  });
});
