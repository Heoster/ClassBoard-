import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PDFDocument } from "pdf-lib";
import { importDocument } from "../lib/importers";

const { createServerClient } = vi.hoisted(() => ({ createServerClient: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient }));
import { middleware } from "../middleware";

describe("local PDF viewing", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it("serves the product page without contacting Supabase", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    const response = await middleware(new NextRequest("https://example.com/"));
    expect(response.status).toBe(200);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("sends signed-in visitors to the dashboard instead of the landing page", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    createServerClient.mockReturnValue({ auth: { getUser: async () => ({ data: { user: { id: "user" } } }) } });
    const request = new NextRequest("https://example.com/", { headers: { cookie: "sb-example-auth-token=session" } });
    const response = await middleware(request);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://example.com/dashboard");
  });

  it("preserves refreshed session cookies on the signed-in entry redirect", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    createServerClient.mockImplementation((_url, _key, options) => ({ auth: { getUser: async () => {
      options.cookies.setAll([{ name: "sb-example-auth-token", value: "refreshed", options: { path: "/", httpOnly: true } }]);
      return { data: { user: { id: "user" } } };
    } } }));
    const response = await middleware(new NextRequest("https://example.com/", { headers: { cookie: "sb-example-auth-token=session" } }));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://example.com/dashboard");
    expect(response.cookies.get("sb-example-auth-token")?.value).toBe("refreshed");
  });

  it("allows the developer page without an account", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    expect((await middleware(new NextRequest("https://example.com/developer"))).status).toBe(200);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("keeps the dashboard protected", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    createServerClient.mockReturnValue({ auth: { getUser: async () => ({ data: { user: null } }) } });
    const response = await middleware(new NextRequest("https://example.com/dashboard"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/sign-in");
  });

  it("lets the local viewer through without contacting Supabase", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    const response = await middleware(new NextRequest("https://example.com/viewer?local=1"));
    expect(response.status).toBe(200);
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("still protects cloud documents", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    createServerClient.mockReturnValue({ auth: { getUser: async () => ({ data: { user: null } }) } });
    const response = await middleware(new NextRequest("https://example.com/viewer?doc=some-id"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/sign-in");
  });

  it("fails closed for protected pages if Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const response = await middleware(new NextRequest("https://example.com/viewer?doc=some-id"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/sign-in");
    expect(location.searchParams.get("next")).toBe("/viewer?doc=some-id");
  });

  it("preserves the requested document when redirecting to sign-in", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    createServerClient.mockReturnValue({ auth: { getUser: async () => ({ data: { user: null } }) } });
    const response = await middleware(new NextRequest("https://example.com/viewer?doc=123"));
    expect(new URL(response.headers.get("location")!).searchParams.get("next")).toBe("/viewer?doc=123");
  });

  it("blocks unfinished QR session upload routes", async () => {
    const response = await middleware(new NextRequest("https://example.com/upload/session"));
    expect(response.status).toBe(404);
  });

  it("does not offer the unverified legacy Android package", async () => {
    const response = await middleware(new NextRequest("https://example.com/CODEEX-STUDIO.apk"));
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("reads a PDF's bytes from the selected file", async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const bytes = await doc.save();
    const result = await importDocument(new File([Uint8Array.from(bytes)], "lesson.pdf", { type: "application/pdf" }));
    expect(result.name).toBe("lesson.pdf");
    expect(new Uint8Array(result.data)).toEqual(bytes);
    expect((await PDFDocument.load(result.data)).getPageCount()).toBe(1);
  });

  it("rejects non-PDF and empty files", async () => {
    await expect(importDocument(new File(["x"], "lesson.txt", { type: "text/plain" }))).rejects.toThrow("Choose a PDF");
    await expect(importDocument(new File([], "empty.pdf", { type: "application/pdf" }))).rejects.toThrow("empty");
  });
});
