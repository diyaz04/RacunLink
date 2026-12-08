export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_RATIO = OG_WIDTH / OG_HEIGHT; // ≈ 1.905
export const MAX_ORIGINAL_BYTES = 5 * 1024 * 1024;
/** Batas ukuran hasil agar preview WhatsApp tetap muncul. */
export const TARGET_BYTES = 300 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type PixelArea = { x: number; y: number; width: number; height: number };

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Format harus JPG, PNG, atau WEBP.";
  if (file.size > MAX_ORIGINAL_BYTES) return "Ukuran gambar maksimal 5 MB.";
  return null;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
    img.src = src;
  });
}

/** Apakah rasio gambar sudah 1.91:1 (toleransi 1%). */
export function hasOgRatio(width: number, height: number): boolean {
  return Math.abs(width / height - OG_RATIO) / OG_RATIO <= 0.01;
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal memproses gambar."))),
      "image/jpeg",
      quality,
    ),
  );
}

/**
 * Potong area tertentu lalu ekspor 1200 × 630 JPEG.
 * Mulai kualitas 0,85; diturunkan bertahap sampai < 300 KB.
 */
export async function renderOgImage(img: HTMLImageElement, area?: PixelArea): Promise<Blob> {
  const crop = area ?? { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight };
  const canvas = document.createElement("canvas");
  canvas.width = OG_WIDTH;
  canvas.height = OG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung canvas.");

  ctx.fillStyle = "#ffffff"; // latar putih untuk PNG transparan
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, OG_WIDTH, OG_HEIGHT);

  let quality = 0.85;
  let blob = await toBlob(canvas, quality);
  while (blob.size > TARGET_BYTES && quality > 0.5) {
    quality = Math.round((quality - 0.07) * 100) / 100;
    blob = await toBlob(canvas, quality);
  }
  return blob;
}
