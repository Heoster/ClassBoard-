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
