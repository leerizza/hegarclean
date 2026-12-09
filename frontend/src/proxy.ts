import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAuthConfig } from "@/server/auth/config";
import { createTimer } from "@/server/timing";

/**
 * Admin only: refresh the Supabase session cookies and send signed-out
 * visitors to the login page. Authorisation (staff role) is checked again in
 * every page and server action; this is not the security boundary.
 */
export async function proxy(request: NextRequest) {
  const config = supabaseAuthConfig();
  let response = NextResponse.next({ request });
  if (!config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  // Server-side session check (Supabase Auth server): refreshes cookies and catches revoked sessions.
  // Pages and actions then verify the JWT locally and check staff access (server/auth/session.ts).
  // Without session cookies getUser() returns at once, with no network call.
  const timer = createTimer("admin_proxy");
  const { data } = await timer.step("get_user", () => supabase.auth.getUser());
  timer.done(data.user ? "signed_in" : "signed_out");

  const isLogin = request.nextUrl.pathname === "/admin/login";
  if (!data.user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
