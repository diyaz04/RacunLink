import { createHash } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatRupiah } from "@/lib/format";
import { imageUrl, shareUrl, siteUrl } from "@/lib/links";

/**
 * Link share RacunLink: /p/[slug]
 * - Bot preview (Facebook, WhatsApp, dll.) → HTML kecil berisi OG tags (200).
 * - Manusia → 302 langsung ke link affiliate. Tanpa halaman perantara, tanpa JS.
 * Catatan: tidak pakai `export const dynamic` karena Cache Components aktif;
 * route ini otomatis dinamis karena membaca header request.
 */

// Crawler preview. JANGAN cocokkan "facebook"/"FBAN"/"FBAV" secara umum:
// itu browser bawaan aplikasi Facebook yang dipakai manusia.
const BOT_UA =
  /facebookexternalhit|Facebot|WhatsApp|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|Googlebot|bingbot|Pinterest|Embedly/i;

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TEXT = 300;

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  price: number | string | null;
  affiliate_url: string;
  image_path: string | null;
  is_active: boolean;
  expires_at: string | null;
};

// Header no-cache untuk SEMUA respons route ini. Bot dan manusia memakai URL yang sama,
// jadi respons tidak boleh disimpan CDN (bisa tertukar: manusia menerima HTML bot).
const NO_CDN_CACHE = {
  "Netlify-CDN-Cache-Control": "no-store",
  "CDN-Cache-Control": "no-store",
  Vary: "User-Agent",
};

export async function GET(request: NextRequest, ctx: RouteContext<"/p/[slug]">) {
  return handle(request, ctx, false);
}

export async function HEAD(request: NextRequest, ctx: RouteContext<"/p/[slug]">) {
  return handle(request, ctx, true);
}

async function handle(request: NextRequest, ctx: RouteContext<"/p/[slug]">, isHead: boolean) {
  const { slug: rawSlug } = await ctx.params;
  const slug = rawSlug.toLowerCase();
  const userAgent = request.headers.get("user-agent") ?? "";
  const isBot = BOT_UA.test(userAgent);

  const { product, fallbackUrl } = await lookup(slug);

  // ---------------- BOT: kirim OG tags ----------------
  if (isBot) {
    if (!product) {
      return new Response(isHead ? null : notFoundHtml(), {
        status: 404,
        headers: htmlHeaders(),
      });
    }
    return new Response(isHead ? null : ogHtml(product, requestOrigin(request)), { status: 200, headers: htmlHeaders() });
  }

  // ---------------- MANUSIA: redirect 302 ----------------
  const usable =
    product &&
    product.is_active &&
    (!product.expires_at || new Date(product.expires_at).getTime() > Date.now());

  const target = usable ? product.affiliate_url : fallbackUrl;

  if (!isHead && product && !isPrefetch(request)) {
    const click = buildClick(request, product.id, userAgent);
    after(async () => {
      try {
        const { error } = await createAdminClient().from("clicks").insert(click);
        if (error) console.error("[p/slug] gagal mencatat klik:", error.message);
      } catch (e) {
        console.error("[p/slug] gagal mencatat klik:", e);
      }
    });
  }

  if (!target) {
    return new Response(isHead ? null : "Link tidak ditemukan.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store, private", ...NO_CDN_CACHE },
    });
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      "Cache-Control": "no-store, private",
      "Referrer-Policy": "no-referrer-when-downgrade",
      ...NO_CDN_CACHE,
    },
  });
}

/** Ambil produk + link fallback. Kalau database bermasalah, tetap ada fallback dari env. */
async function lookup(slug: string): Promise<{ product: ProductRow | null; fallbackUrl: string | null }> {
  const envFallback = process.env.DEFAULT_AFFILIATE_URL?.trim() || null;

  if (!SLUG_RE.test(slug) || slug.length > 80) {
    return { product: null, fallbackUrl: await settingsFallback().catch(() => null) ?? envFallback };
  }

  try {
    const supabase = createAdminClient();
    const [productRes, settingsRes] = await Promise.all([
      supabase
        .from("products")
        .select("id, slug, name, price, affiliate_url, image_path, is_active, expires_at")
        .eq("slug", slug)
        .maybeSingle<ProductRow>(),
      supabase.from("settings").select("default_affiliate_url").eq("id", 1).maybeSingle(),
    ]);
    if (productRes.error) console.error("[p/slug] query produk:", productRes.error.message);
    if (settingsRes.error) console.error("[p/slug] query settings:", settingsRes.error.message);

    return {
      product: productRes.data ?? null,
      fallbackUrl: settingsRes.data?.default_affiliate_url?.trim() || envFallback,
    };
  } catch (e) {
    console.error("[p/slug] database tidak bisa diakses:", e);
    return { product: null, fallbackUrl: envFallback };
  }
}

async function settingsFallback(): Promise<string | null> {
  const { data } = await createAdminClient()
    .from("settings")
    .select("default_affiliate_url")
    .eq("id", 1)
    .maybeSingle();
  return data?.default_affiliate_url?.trim() || null;
}

/** Browser kadang memuat link duluan (prefetch/preview) tanpa diklik: jangan dihitung. */
function isPrefetch(request: NextRequest): boolean {
  const h = request.headers;
  const purpose = `${h.get("purpose") ?? ""} ${h.get("sec-purpose") ?? ""}`.toLowerCase();
  return (
    purpose.includes("prefetch") ||
    (h.get("x-purpose") ?? "").toLowerCase() === "preview" ||
    (h.get("x-moz") ?? "").toLowerCase() === "prefetch"
  );
}

function buildClick(request: NextRequest, productId: string, userAgent: string) {
  const src = request.nextUrl.searchParams.get("src");
  const source = src === "fb" || src === "wa" ? src : "direct";

  const ip =
    request.headers.get("x-nf-client-connection-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";

  // Tanggal WIB (YYYY-MM-DD): klik unik dihitung per hari tanpa menyimpan IP asli.
  const wibDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const ipHash = ip
    ? createHash("sha256").update(`${ip}|${wibDate}|${process.env.IP_HASH_SALT ?? ""}`).digest("hex")
    : null;

  return {
    product_id: productId,
    source,
    referer: request.headers.get("referer")?.slice(0, MAX_TEXT) ?? null,
    user_agent: userAgent.slice(0, MAX_TEXT) || null,
    ip_hash: ipHash,
  };
}

function htmlHeaders(): HeadersInit {
  return {
    "Content-Type": "text/html; charset=utf-8",
    // Jangan pakai "public": CDN cache per URL bisa menyajikan HTML bot ke manusia.
    "Cache-Control": "private, max-age=0",
    "X-Robots-Tag": "noindex",
    ...NO_CDN_CACHE,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const HOST_RE = /^[a-z0-9.-]+(:\d{1,5})?$/i;

/**
 * Origin dari domain yang sedang dipakai (domain utama ATAU cadangan),
 * supaya og:url cocok dengan link yang dibagikan. Host tidak valid → NEXT_PUBLIC_SITE_URL.
 */
function requestOrigin(request: NextRequest): string {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();
  if (!host || !HOST_RE.test(host)) return siteUrl();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  return `${isLocal ? request.nextUrl.protocol.replace(":", "") : "https"}://${host.toLowerCase()}`;
}

function ogHtml(p: ProductRow, origin: string): string {
  const title = escapeHtml(p.name);
  const price = p.price === null || p.price === "" ? null : Number(p.price);
  const description = escapeHtml(
    price !== null && Number.isFinite(price)
      ? `Harga ${formatRupiah(price)} — cek detailnya di sini`
      : "Cek detailnya di sini",
  );
  const url = escapeHtml(shareUrl(p.slug, undefined, origin));
  const image = imageUrl(p.image_path);

  const imageTags = image
    ? `<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:image:secure_url" content="${escapeHtml(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:image" content="${escapeHtml(image)}">`
    : "";

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="robots" content="noindex">
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="id_ID">
${imageTags}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<link rel="canonical" href="${url}">
</head>
<body><h1>${title}</h1><p>${description}</p></body>
</html>`;
}

function notFoundHtml(): string {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Link tidak ditemukan</title><meta name="robots" content="noindex"></head><body><p>Link tidak ditemukan.</p></body></html>`;
}
