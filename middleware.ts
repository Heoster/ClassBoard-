import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // The developer page and local viewer work without an account.
  if (request.nextUrl.pathname === "/developer") return NextResponse.next({ request });
  // The local viewer must be reachable without a Supabase session or network.
  if (request.nextUrl.pathname === "/viewer" && (!request.nextUrl.searchParams.has("doc") || request.nextUrl.searchParams.get("local") === "1")) {
    return NextResponse.next({ request });
  }
  // Without a Supabase session cookie there is nothing to verify on the public page.
  if (request.nextUrl.pathname === "/" && !request.cookies.getAll().some(cookie => /^sb-.*-auth-token(?:\.\d+)?$/.test(cookie.name))) {
    return NextResponse.next({ request });
  }
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const pathname = request.nextUrl.pathname;
  // A verified session skips the marketing page; anonymous visitors can still
  // see it even if authentication is temporarily unavailable.
  let user;
  try {
    ({ data: { user } } = await supabase.auth.getUser());
  } catch (error) {
    if (pathname === "/") return response;
    throw error;
  }
  const redirectWithCookies = (url: URL) => {
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
    return redirect;
  };
  if (pathname === "/" && user) return redirectWithCookies(new URL("/dashboard", request.url));

  // Public routes: no login required (download APK, auth, assets handled by matcher)
  const isPublic =
    pathname === "/" ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/download") ||
    pathname === "/CODEEX-STUDIO.apk" ||
    pathname.startsWith("/.well-known") ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js" ||
    pathname === "/offline.html" ||
    pathname.startsWith("/upload") ||   // student QR upload — no auth required
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/favicon.svg" ||
    pathname === "/apple-touch-icon.svg" ||
    pathname.startsWith("/icon-");

  if (!user && !isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/sign-in";
    loginUrl.searchParams.set("next", pathname);
    return redirectWithCookies(loginUrl);
  }
  // Logged-in users hitting sign-in should go to their dashboard
  if (user && pathname === "/sign-in") return redirectWithCookies(new URL("/dashboard", request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
