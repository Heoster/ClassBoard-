import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function isPublicRoute(pathname: string) {
  return pathname === "/" || pathname.startsWith("/sign-in") || pathname.startsWith("/download") ||
    pathname.startsWith("/.well-known") ||
    pathname === "/manifest.json" || pathname === "/sw.js" || pathname === "/offline.html" ||
    pathname.startsWith("/upload") || pathname.startsWith("/_next") || pathname === "/favicon.ico" ||
    pathname === "/favicon.svg" || pathname === "/apple-touch-icon.svg" || pathname.startsWith("/icon-");
}

export async function middleware(request: NextRequest) {
  // A stale repository APK is not a verified release of this version.
  if (request.nextUrl.pathname === "/CODEEX-STUDIO.apk") return new NextResponse("Android release not available", { status: 404, headers: { "Cache-Control": "no-store" } });
  // The phone-to-board session handoff is not implemented; fail closed before streaming.
  if (request.nextUrl.pathname.startsWith("/upload/")) return new NextResponse("Session upload is not available", { status: 404, headers: { "Cache-Control": "no-store" } });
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
  if (!url || !key) {
    if (isPublicRoute(request.nextUrl.pathname)) return response;
    const loginUrl = new URL("/sign-in", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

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

  // Public routes do not require authentication.
  const isPublic = isPublicRoute(pathname);

  if (!user && !isPublic) {
    const loginUrl = new URL("/sign-in", request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    return redirectWithCookies(loginUrl);
  }
  // Logged-in users hitting sign-in should go to their dashboard
  if (user && pathname === "/sign-in") return redirectWithCookies(new URL("/dashboard", request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
