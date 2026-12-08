# RacunLink

Web pribadi untuk membuat link promosi affiliate Shopee yang dibagikan di Facebook dan WhatsApp.
Bot preview (Facebook, WhatsApp, dll.) menerima gambar + judul produk, pengunjung manusia langsung
di-redirect 302 ke link affiliate.

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Buka http://localhost:3000/login. SQL database ada di `supabase/migrations/` dan dijalankan manual
lewat Supabase → SQL Editor, berurutan (001, 002, 003).

## Domain utama & domain cadangan

Semua link share (`https://domain/p/nama-produk`) dibuat memakai **domain utama** yang diatur di
**Dashboard → Pengaturan → Domain**. Kalau daftar domain kosong, dipakai `NEXT_PUBLIC_SITE_URL`.

Route `/p/[slug]` jalan di domain mana pun yang tersambung ke situs Netlify ini, jadi link lama tetap
redirect walaupun domain utama sudah diganti. Preview bot (`og:url`) otomatis memakai domain yang
sedang diakses.

### Menambah domain (alias) di Netlify

1. Netlify → pilih situs → **Domain management** → **Add a domain** (atau **Add domain alias** kalau
   domain utama Netlify sudah ada) → ketik domainnya, mis. `racun2.my.id`.
2. Atur DNS di tempat beli domain:
   - Domain apex (`racun2.my.id`): pakai Netlify DNS (ganti nameserver ke yang diberikan Netlify), atau
     buat record `A` ke load balancer Netlify `75.2.60.5`.
   - Subdomain (`go.racun2.my.id`): record `CNAME` ke `nama-situs.netlify.app`.
3. Tunggu sampai Netlify menampilkan domain **terverifikasi** dan sertifikat HTTPS **aktif**
   (biasanya beberapa menit, kadang sampai 24 jam).
4. Cek: buka `https://racun2.my.id/p/slug-produk` → harus langsung masuk Shopee.
5. Dashboard → Pengaturan → Domain → **Tambah** `racun2.my.id` (masih sebagai cadangan).

> Login dashboard tetap lewat domain utama situs. Domain cadangan cukup untuk link share.

### Pindah domain saat domain utama bermasalah (mis. diblokir Facebook)

1. Pastikan domain cadangan sudah tersambung dan HTTPS aktif (langkah di atas).
2. Dashboard → Pengaturan → Domain → **Jadikan utama** pada domain cadangan.
   Mulai saat itu semua tombol salin link dan caption memakai domain baru.
3. Bagikan ulang link produk yang masih dipromosikan memakai domain baru.
4. Cek preview di [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
   (tombol "Refresh preview FB" di halaman detail produk), klik **Scrape Again**.
5. Jangan hapus domain lama dari Netlify selama masih ada link lama yang beredar — link itu tetap
   redirect selama domainnya tersambung.
6. Kalau domain utama di Supabase Auth / `NEXT_PUBLIC_SITE_URL` juga ikut diganti, perbarui
   environment variable di Netlify lalu deploy ulang.

## Catatan keamanan

- `SUPABASE_SERVICE_ROLE_KEY` hanya di `.env.local` dan environment variable Netlify. Jangan pernah
  di kode frontend atau di GitHub.
- Hanya user yang terdaftar di tabel `admins` yang bisa mengakses data (RLS).
