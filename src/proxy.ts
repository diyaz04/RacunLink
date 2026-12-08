import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (Next.js 16, dulu "middleware"):
 * - menyegarkan cookie sesi Supabase
 * - /dashboard/* wajib login → kalau belum, lempar ke /login
 * Route /p/* sengaja TIDAK lewat sini (lihat matcher) agar redirect tetap cepat.
 * Ini cuma cek awal; cek admin yang sebenarnya ada di requireAdmin() (src/lib/auth.ts).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard");

  if (!url || !key) {
    if (isDashboard) return redirectToLogin(request, "env");
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Jangan taruh kode lain di antara createServerClient dan getClaims().
  const { data } = await supabase.auth.getClaims();

  if (isDashboard && !data?.claims) {
    const redirect = redirectToLogin(request);
    // Bawa cookie yang mungkin baru dihapus/diperbarui.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

function redirectToLogin(request: NextRequest, error?: string) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.search = error ? `?error=${error}` : "";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/api/:path*"],
};
