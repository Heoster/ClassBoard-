import { describe, expect, it, vi } from "vitest";
import { runInNewContext } from "node:vm";
import { installedAppEntryScript } from "../lib/device/app-entry";

function runEntry({ native = false, displayMode = "browser" }: { native?: boolean; displayMode?: string }) {
  const replace = vi.fn();
  const add = vi.fn();
  const window = {
    Capacitor: { isNativePlatform: () => native },
    matchMedia: (query: string) => ({ matches: query === `(display-mode: ${displayMode})` }),
    navigator: {},
    location: { replace },
  };
  runInNewContext(installedAppEntryScript, { window, document: { documentElement: { classList: { add } } } });
  return { replace, add };
}

describe("installed app entry", () => {
  it.each([{ native: true }, ...["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"].map(displayMode => ({ displayMode }))])("opens the board in an installed app", mode => {
    const { replace, add } = runEntry(mode);
    expect(add).toHaveBeenCalledWith("native-entry");
    expect(replace).toHaveBeenCalledWith("/viewer?local=1");
  });
  it("keeps the product page for browser visitors", () => {
    const { replace, add } = runEntry({});
    expect(replace).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });
});

describe("installed viewer launch compatibility", () => {
  it("checks only a bare installed viewer entry, not normal or explicit local/cloud routes", async () => {
    const { shouldCheckLegacyInstalledEntry } = await import("../lib/device/app-entry");
    expect(shouldCheckLegacyInstalledEntry(true, "")).toBe(true);
    expect(shouldCheckLegacyInstalledEntry(false, "")).toBe(false);
    expect(shouldCheckLegacyInstalledEntry(true, "local=1")).toBe(false);
    expect(shouldCheckLegacyInstalledEntry(true, "board=1")).toBe(false);
    expect(shouldCheckLegacyInstalledEntry(true, "doc=abc")).toBe(false);
    expect(shouldCheckLegacyInstalledEntry(true, "page=2")).toBe(false);
  });
});
