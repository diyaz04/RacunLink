import { formatRupiah } from "@/lib/format";
import { siteHost } from "@/lib/links";
import { ProductImage } from "./product-image";

/** Tiruan sederhana kartu link di postingan Facebook. */
export function FbPreview({
  imageSrc,
  name,
  price,
  base,
}: {
  imageSrc: string | null;
  name: string;
  price: number | null;
  /** Domain utama; tampil kecil di atas judul. */
  base?: string;
}) {
  const description = price !== null ? `Harga ${formatRupiah(price)} — cek detailnya di sini` : "Cek detailnya di sini";
  return (
    <figure className="overflow-hidden rounded-xl border border-[#3e4042] bg-[#242526]">
      <ProductImage src={imageSrc} alt={name || "Pratinjau"} />
      <figcaption className="border-t border-[#3e4042] bg-[#3a3b3c] px-3 py-2.5">
        <p className="truncate text-xs uppercase text-[#b0b3b8]">{siteHost(base)}</p>
        <p className="line-clamp-2 text-[15px] leading-snug font-semibold text-[#e4e6eb]">
          {name || "Nama produk"}
        </p>
        <p className="truncate text-sm text-[#b0b3b8]">{description}</p>
      </figcaption>
    </figure>
  );
}
