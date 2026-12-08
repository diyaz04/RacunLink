import { ImageIcon } from "lucide-react";

/** Gambar 1.91:1. Pakai <img> biasa: file sudah 1200×630 dan dilayani CDN Cloudinary. */
export function ProductImage({
  src,
  alt,
  className = "",
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`relative aspect-[1200/630] overflow-hidden bg-background ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-muted">
          <ImageIcon className="size-8" aria-hidden />
        </div>
      )}
    </div>
  );
}
