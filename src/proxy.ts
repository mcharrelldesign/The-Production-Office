import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath, HOME_PATH } from "@/lib/auth/rules";
import { publicSupabaseKey } from "@/lib/config/env-schema";

/**
 * Runs before every page request:
 *  1. refreshes the Supabase session cookie, so Server Components see a valid token;
 *  2. optimistically sends anyone without a session to sign-in.
 * Membership is checked next to the data by requireMember(), and again by RLS.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = publicSupabaseKey(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const { pathname, search } = request.nextUrl;

  if (!url || !key || !process.env.APP_OWNER_EMAIL?.trim()) {
    // Unconfigured: protected pages and the sign-in form fail closed with a setup message.
    if (pathname === "/sign-in" && request.nextUrl.searchParams.get("error") === "config") return NextResponse.next();
    return pathname.startsWith("/system") ? NextResponse.next() : redirectTo(request, "/sign-in?error=config");
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const signedIn = Boolean(claims?.sub);

  // Signed-in people skip the form, unless they were sent here with a problem to read
  // (e.g. ?error=no-access), which would otherwise loop.
  if (pathname === "/sign-in") {
    return signedIn && !request.nextUrl.searchParams.has("error") ? redirectTo(request, HOME_PATH, response) : response;
  }
  if (isPublicPath(pathname)) return response;

  if (!signedIn) {
    const next = encodeURIComponent(pathname + search);
    return redirectTo(request, `/sign-in?next=${next}`, response);
  }

  return response;
}

/** Redirect while keeping any refreshed auth cookies and no-store headers. */
function redirectTo(request: NextRequest, path: string, carry?: NextResponse) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  if (carry) {
    for (const cookie of carry.cookies.getAll()) redirect.cookies.set(cookie);
    const cacheControl = carry.headers.get("cache-control");
    if (cacheControl) redirect.headers.set("cache-control", cacheControl);
  }
  return redirect;
}

export const config = {
  matcher: [
    // Everything except Next internals and static files.
    "/((?!_next/static|_next/image|icon.svg|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|woff2?)$).*)",
  ],
};
