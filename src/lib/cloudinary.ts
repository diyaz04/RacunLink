import "server-only";
import { createHash } from "node:crypto";

/**
 * Upload & hapus gambar produk di Cloudinary (signed, lewat server).
 * API secret hanya dipakai di sini — jangan pernah dikirim ke browser.
 * Database (products.image_path) hanya menyimpan URL https hasil upload.
 */

const FOLDER = "racunlink";
const TIMEOUT_MS = 20_000;

type Config = { cloud: string; key: string; secret: string };

function config(): Config | null {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export function cloudinaryReady(): boolean {
  return config() !== null;
}

/** Tanda tangan Cloudinary: sha1("a=1&b=2" + api_secret), parameter diurutkan abjad. */
function sign(params: Record<string, string>, secret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + secret).digest("hex");
}

function endpoint(cfg: Config, action: "upload" | "destroy") {
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloud)}/image/${action}`;
}

export type UploadResult = { ok: true; url: string; publicId: string } | { ok: false; error: string };

/** Upload JPEG hasil crop. `name` jadi bagian public_id: racunlink/<name>. */
export async function uploadImage(file: Blob, name: string): Promise<UploadResult> {
  const cfg = config();
  if (!cfg) return { ok: false, error: "Cloudinary belum dikonfigurasi (CLOUDINARY_* di environment)." };

  const params = {
    public_id: `${FOLDER}/${name}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const body = new FormData();
  body.set("file", file, `${name}.jpg`);
  body.set("api_key", cfg.key);
  body.set("signature", sign(params, cfg.secret));
  for (const [k, v] of Object.entries(params)) body.set(k, v);

  try {
    const res = await fetch(endpoint(cfg, "upload"), { method: "POST", body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const json = (await res.json().catch(() => null)) as { secure_url?: string; public_id?: string; error?: { message?: string } } | null;
    if (!res.ok || !json?.secure_url || !json.public_id) {
      console.error("cloudinary upload", res.status, json?.error?.message);
      return { ok: false, error: "Upload gambar ke Cloudinary gagal." };
    }
    return { ok: true, url: json.secure_url, publicId: json.public_id };
  } catch (err) {
    console.error("cloudinary upload", err);
    return { ok: false, error: "Upload gambar ke Cloudinary gagal (koneksi)." };
  }
}

/**
 * Ambil public_id dari URL Cloudinary milik akun ini, mis.
 * https://res.cloudinary.com/<cloud>/image/upload/v1733/racunlink/nama-ab12-1733.jpg → racunlink/nama-ab12-1733
 * Null kalau bukan URL Cloudinary akun ini.
 */
export function publicIdFromUrl(url: string): string | null {
  const cfg = config();
  if (!cfg) return null;
  try {
    const u = new URL(url);
    const prefix = `/${cfg.cloud}/image/upload/`;
    if (u.hostname !== "res.cloudinary.com" || !u.pathname.startsWith(prefix)) return null;
    const rest = decodeURIComponent(u.pathname.slice(prefix.length)).replace(/^v\d+\//, "");
    const id = rest.replace(/\.[a-z0-9]+$/i, "");
    return id.startsWith(`${FOLDER}/`) ? id : null;
  } catch {
    return null;
  }
}

/** Hapus gambar (plus purge cache CDN). Gagal hapus tidak fatal — cukup dicatat. */
export async function destroyImage(publicId: string): Promise<boolean> {
  const cfg = config();
  if (!cfg) return false;
  const params = { invalidate: "true", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  body.set("api_key", cfg.key);
  body.set("signature", sign(params, cfg.secret));
  for (const [k, v] of Object.entries(params)) body.set(k, v);
  try {
    const res = await fetch(endpoint(cfg, "destroy"), { method: "POST", body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const json = (await res.json().catch(() => null)) as { result?: string } | null;
    if (!res.ok || (json?.result !== "ok" && json?.result !== "not found")) {
      console.error("cloudinary destroy", res.status, json);
      return false;
    }
    return true;
  } catch (err) {
    console.error("cloudinary destroy", err);
    return false;
  }
}
