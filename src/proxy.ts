import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, authConfigured } from "@/lib/supabase/env";

/**
 * Keeps the login fresh and sends signed-out visitors to /login.
 * Without Supabase settings the app runs in prototype mode and this does nothing.
 */
export async function proxy(request: NextRequest) {
  if (!authConfigured()) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL!, SUPABASE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims?.sub;
  const path = request.nextUrl.pathname;

  if (!signedIn && path !== "/login" && path !== "/privacy" && path !== "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (signedIn && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/resources";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Pages only. API routes check the login themselves and answer 401 instead of redirecting.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|logo.png).*)"],
};
