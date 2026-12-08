# RacunLink

Web pribadi untuk membuat link promosi affiliate Shopee yang dibagikan di Facebook dan WhatsApp.
Bot preview (Facebook, WhatsApp, dll.) menerima gambar + judul produk, pengunjung manusia langsung
di-redirect 302 ke link affiliate.

Gambar produk disimpan di **Cloudinary** (folder `racunlink/`); Supabase hanya menyimpan URL-nya.

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Buka http://localhost:3000/login. SQL database ada di `supabase/migrations/` dan dijalankan manual
lewat Supabase → SQL Editor, berurutan (001, 002, 003, 004).

## Deploy ke Netlify

Netlify memasang runtime Next.js-nya otomatis. Pengaturan build sudah ada di `netlify.toml`
(perintah `npm run build`, Node.js 22).

### 1. Push ke GitHub (repo privat)

1. github.com → **New repository** → nama mis. `racunlink` → pilih **Private** → jangan centang
   README/.gitignore → **Create repository**.
2. Di folder `racunlink/`:

   ```bash
   git remote add origin https://github.com/USERNAME/racunlink.git
   git push -u origin master
   ```

3. Pastikan `.env.local` **tidak** ikut ter-push (sudah di `.gitignore`).

### 2. Buat situs di Netlify

1. Netlify → **Add new project** → **Import an existing project** → **GitHub** → pilih repo `racunlink`.
2. Build settings biarkan terisi otomatis dari `netlify.toml`.
3. Sebelum **Deploy**, isi **Environment variables** (atau nanti di Project configuration →
   Environment variables, lalu deploy ulang):

   | Nama | Isi |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | sama dengan `.env.local` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | sama dengan `.env.local` |
   | `SUPABASE_SERVICE_ROLE_KEY` | sama dengan `.env.local` — centang **Contains secret values** |
   | `IP_HASH_SALT` | sama dengan `.env.local` (supaya hitungan klik unik konsisten) |
   | `NEXT_PUBLIC_SITE_URL` | `https://nama-situs.netlify.app` (nanti diganti domain sendiri) |
   | `DEFAULT_AFFILIATE_URL` | link affiliate umum (cadangan kalau database tidak bisa diakses) |
   | `CLOUDINARY_CLOUD_NAME` | sama dengan `.env.local` |
   | `CLOUDINARY_API_KEY` | sama dengan `.env.local` |
   | `CLOUDINARY_API_SECRET` | sama dengan `.env.local` — centang **Contains secret values** |

   > Variabel `NEXT_PUBLIC_*` ditanam saat build. Setiap mengubahnya, jalankan
   > **Deploys → Trigger deploy → Deploy site**.

4. Setelah deploy selesai, buka `https://nama-situs.netlify.app/login` dan masuk.

### 3. Supabase

Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://nama-situs.netlify.app` (atau domain sendiri kalau sudah tersambung).
- **Redirect URLs**: tambahkan URL yang sama.

### 4. Domain sendiri (opsional)

Netlify → **Domain management → Add a domain** → ikuti petunjuk DNS (lihat bagian domain di bawah).
Setelah HTTPS aktif: ganti `NEXT_PUBLIC_SITE_URL` + Site URL Supabase ke domain baru, deploy ulang,
lalu tambahkan domainnya di Dashboard → Pengaturan → Domain.

### 5. Jaga Supabase tetap aktif

Supabase free tier mem-pause project yang tidak aktif ±7 hari, dan kalau ter-pause **semua link
share mati**. Fungsi terjadwal `netlify/functions/keep-alive.mts` melakukan query ringan tiap 2 hari
(03.00 WIB). Cek di Netlify → **Logs → Functions → keep-alive** (bisa juga "Run now").
Selain itu, kalau database gagal diakses, `/p/[slug]` tetap redirect ke `DEFAULT_AFFILIATE_URL`.

### 6. Cek link dari terminal

```bash
bash scripts/check-link.sh https://nama-situs.netlify.app/p/slug-produk
```

Bot harus **200 + og:image** (gambar < 300 KB), orang harus **302** ke link affiliate. Cek "orang"
memakai HEAD, jadi tidak tercatat sebagai klik. Di Windows jalankan lewat Git Bash.

### Checklist tes setelah online

- [ ] `scripts/check-link.sh` → bot 200 + og:image, orang 302 ke Shopee
- [ ] Jalankan check-link dua kali berturut-turut: cek orang tetap 302 setelah bot (tidak ada cache CDN yang tertukar)
- [ ] [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/): tempel link → **Scrape Again** → gambar & judul benar
- [ ] Posting link di Facebook dengan privasi "Hanya saya" → preview gambar sesuai produk
- [ ] Klik preview dari aplikasi Facebook di Android → langsung masuk Shopee tanpa halaman perantara
- [ ] Ulangi di iPhone (kalau ada)
- [ ] Kirim link versi WA ke diri sendiri → preview muncul, klik masuk Shopee
- [ ] Klik tercatat di Statistik dengan sumber yang benar (FB / WA) — membuktikan pencatatan klik jalan di Netlify
- [ ] Nonaktifkan produk → klik masuk ke link fallback
- [ ] Netlify → Logs → Functions → keep-alive → Run now → log "keep-alive: ok"
- [ ] Cek di Shopee Affiliate bahwa klik dari link tercatat di laporan affiliate
- [ ] Seminggu kemudian: cek pemakaian kredit di Netlify → **Usage** (tiap klik = 1 pemanggilan fungsi)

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
