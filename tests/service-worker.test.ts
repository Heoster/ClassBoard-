import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

function loadWorker() {
  const handlers: Record<string, (event: any) => void> = {};
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { location: { origin: "https://classboard.example" }, addEventListener: (name: string, fn: (event: any) => void) => { handlers[name] = fn; } },
    URL, setTimeout, Promise, console,
  });
  return handlers;
}

describe("service worker privacy", () => {
  it("does not intercept private APIs, cloud pages or Supabase requests", () => {
    const handlers = loadWorker();
    for (const url of ["https://classboard.example/api/private", "https://classboard.example/dashboard", "https://classboard.example/viewer?doc=private", "https://project.supabase.co/rest/v1/annotations"]) {
      let intercepted = false;
      handlers.fetch({ request: { method: "GET", url, mode: "navigate" }, respondWith: () => { intercepted = true; } });
      expect(intercepted, url).toBe(false);
    }
  });
  it("does not cache or intercept Next.js assets, including stable development chunk names", () => {
    const handlers = loadWorker();
    for (const path of ["/_next/static/chunks/webpack.js", "/_next/static/chunks/app-pages-internals.js", "/_next/static/chunks/123-abc.js"]) {
      let intercepted = false;
      handlers.fetch({ request: { method: "GET", url: `https://classboard.example${path}`, mode: "same-origin" }, respondWith: () => { intercepted = true; } });
      expect(intercepted, path).toBe(false);
    }
  });
  it("retains an offline fallback for the local-only viewer", () => {
    const handlers = loadWorker();
    let intercepted = false;
    handlers.fetch({ request: { method: "GET", url: "https://classboard.example/viewer?local=1", mode: "navigate", clone() { return this; } }, respondWith: (promise: Promise<unknown>) => { intercepted = true; promise.catch(() => {}); } });
    expect(intercepted).toBe(true);
  });
});
