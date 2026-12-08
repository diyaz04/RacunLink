/**
 * Netlify Edge Function untuk /p/*.
 *
 * Masalah: CDN Netlify sengaja menempelkan SEMUA query dari request (mis. ?src=fb&fbclid=...)
 * ke header Location pada redirect 3xx dari function, kalau Location belum punya query.
 * Akibatnya link affiliate Shopee ikut ketempelan ?src=fb. Tidak ada setelan untuk mematikannya.
 * https://answers.netlify.com/t/redirect-origin-response-modified-by-netlify-proxy/95642
 *
 * Solusi: setelah respons dari route /p/[slug] keluar, kalau query di Location SAMA PERSIS dengan
 * query request (berarti ditempel Netlify, bukan bagian link affiliate), buang query tersebut.
 * Respons dari edge function tidak ditempeli lagi oleh Netlify.
 * Lokal (next dev) tidak terpengaruh: edge function ini hanya jalan di Netlify.
 */

type EdgeContext = { next: () => Promise<Response> };

export default async function cleanRedirect(request: Request, context: EdgeContext): Promise<Response> {
  const response = await context.next();
  if (response.status < 300 || response.status >= 400) return response;

  const location = response.headers.get("location");
  const requestSearch = new URL(request.url).search;
  if (!location || !requestSearch) return response;

  let target: URL;
  try {
    target = new URL(location, request.url);
  } catch {
    return response;
  }
  if (target.search !== requestSearch) return response;

  target.search = "";
  const headers = new Headers(response.headers);
  headers.set("location", target.toString());
  return new Response(null, { status: response.status, headers });
}

export const config = { path: "/p/*" };
