import type { MetadataRoute } from "next";

// /p/* sengaja TIDAK dilarang: crawler Facebook/WhatsApp butuh akses untuk membaca OG tags
// (halaman itu sendiri sudah diberi X-Robots-Tag: noindex).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/dashboard", "/api", "/login"] },
  };
}
