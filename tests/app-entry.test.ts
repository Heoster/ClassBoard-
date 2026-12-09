import { describe, expect, it, vi } from "vitest";
import { runInNewContext } from "node:vm";
import { installedAppEntryScript } from "../lib/device/app-entry";

function runEntry({ native = false, standalone = false }: { native?: boolean; standalone?: boolean }) {
  const replace = vi.fn();
  const add = vi.fn();
  const window = {
    Capacitor: { isNativePlatform: () => native },
    matchMedia: (query: string) => ({ matches: standalone && query.includes("standalone") }),
    navigator: {},
    location: { replace },
  };
  runInNewContext(installedAppEntryScript, { window, document: { documentElement: { classList: { add } } } });
  return { replace, add };
}

describe("installed app entry", () => {
  it.each([{ native: true }, { standalone: true }])("opens the board in an installed app", mode => {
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
