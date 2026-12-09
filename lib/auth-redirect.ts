/** Restrict post-login navigation to a same-origin path, never a URL or script. */
export function safeAuthRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/dashboard";
  try {
    const target = new URL(value, "https://classboard.invalid");
    if (target.origin !== "https://classboard.invalid" || target.pathname === "/sign-in") return "/dashboard";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/dashboard";
  }
}
