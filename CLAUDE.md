# RacunLink

Web pribadi untuk membuat link promosi affiliate Shopee yang dibagikan di Facebook dan WhatsApp.
Satu admin. Bahasa UI: Indonesia.

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: Postgres, Auth (email + password). Hanya menyimpan URL gambar.
- Cloudinary: penyimpanan gambar produk (upload signed lewat server, `src/lib/cloudinary.ts`). API secret hanya di server.
- Deploy: Netlify (free tier). Tanpa layanan berbayar, tanpa API AI.

## Aturan inti
- Link share: /p/[slug]. Route ini adalah Route Handler (bukan halaman React).
- Bot preview (facebookexternalhit, Facebot, WhatsApp, Twitterbot, TelegramBot, dll.) menerima HTML kecil berisi OG tags.
- Pengunjung manusia menerima redirect 302 langsung ke affiliate_url. Tanpa halaman perantara, tanpa JavaScript.
- Produk nonaktif atau kedaluwarsa: redirect 302 ke settings.default_affiliate_url.
- Klik manusia dicatat ke tabel clicks; bot tidak dicatat.
- Service role key hanya dipakai di server. Jangan pernah di client component.
- Zona waktu statistik: Asia/Jakarta.

## Desain
- Tema gelap, aksen hijau-lime (#A3E635), font Inter.
- Jangan pakai logo, nama, atau warna oranye Shopee.
- Mobile-first: admin sering membuka dashboard dari HP.

## Catatan teknis (koreksi dari RENCANA-KERJA.md)
- Next.js 16: `middleware.ts` sudah diganti `proxy.ts`. Cek docs di `node_modules/next/dist/docs/` sebelum memakai API Next.js.
- Respons bot di /p/[slug] JANGAN di-cache CDN (CDN cache per URL bisa menyajikan HTML bot ke manusia). Pakai `Cache-Control: private, max-age=0` + `Netlify-CDN-Cache-Control: no-store`. Respons 302: `no-store`.
- Kalau query Supabase gagal di /p/[slug], tetap redirect ke env `DEFAULT_AFFILIATE_URL` (fallback tanpa DB).
- RLS hanya untuk admin: user harus terdaftar di tabel `admins` (dicek fungsi `public.is_admin()`), bukan semua user authenticated. Skema ada di `supabase/migrations/`; SQL dijalankan manual oleh admin di SQL Editor.
- og:image target < 300 KB agar preview WhatsApp muncul.
- Abaikan prefetch: header `Purpose`/`Sec-Purpose: prefetch`, `X-Purpose: preview`, `X-Moz: prefetch`.

@AGENTS.md
