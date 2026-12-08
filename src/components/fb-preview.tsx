import { siteHost } from "@/lib/links";
import { previewDescription, previewTitle } from "@/lib/preview";
import { ProductImage } from "./product-image";

/** Tiruan sederhana kartu link di postingan Facebook. */
export function FbPreview({
  imageSrc,
  name,
  price,
  title,
  description,
  base,
}: {
  imageSrc: string | null;
  name: string;
  price: number | null;
  /** Judul preview khusus (opsional). */
  title?: string | null;
  /** Deskripsi preview khusus (opsional). */
  description?: string | null;
  /** Domain utama; tampil kecil di atas judul. */
  base?: string;
}) {
  const src = { name: name || "Nama produk", price, preview_title: title, preview_description: description };
  const shownTitle = previewTitle(src);
  return (
    <figure className="overflow-hidden rounded-xl border border-[#3e4042] bg-[#242526]">
      <ProductImage src={imageSrc} alt={shownTitle} />
      <figcaption className="border-t border-[#3e4042] bg-[#3a3b3c] px-3 py-2.5">
        <p className="truncate text-xs uppercase text-[#b0b3b8]">{siteHost(base)}</p>
        <p className="line-clamp-2 text-[15px] leading-snug font-semibold text-[#e4e6eb]">{shownTitle}</p>
        <p className="truncate text-sm text-[#b0b3b8]">{previewDescription(src)}</p>
      </figcaption>
    </figure>
  );
}
