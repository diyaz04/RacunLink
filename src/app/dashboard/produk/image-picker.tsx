"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Crop, ImagePlus, Loader2 } from "lucide-react";
import {
  ACCEPTED_TYPES,
  OG_RATIO,
  hasOgRatio,
  loadImage,
  renderOgImage,
  validateImageFile,
} from "@/lib/image";

type Props = {
  /** Dipanggil dengan hasil JPEG 1200×630 (atau null jika dibatalkan). */
  onChange: (result: { blob: Blob; previewUrl: string } | null) => void;
  hasImage: boolean;
  error?: string;
};

export function ImagePicker({ onChange, hasImage, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ url: string; img: HTMLImageElement } | null>(null);
  const [cropping, setCropping] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Bersihkan object URL sumber saat diganti / unmount.
  useEffect(() => () => {
    if (source) URL.revokeObjectURL(source.url);
  }, [source]);

  const emit = useCallback(
    async (img: HTMLImageElement, pixels?: Area) => {
      setBusy(true);
      try {
        const blob = await renderOgImage(img, pixels);
        onChange({ blob, previewUrl: URL.createObjectURL(blob) });
      } catch (e) {
        setLocalError(e instanceof Error ? e.message : "Gagal memproses gambar.");
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    const invalid = validateImageFile(file);
    if (invalid) {
      setLocalError(invalid);
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      setSource({ url, img });
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      if (hasOgRatio(img.naturalWidth, img.naturalHeight)) {
        setCropping(false);
        await emit(img);
      } else {
        setCropping(true);
      }
    } catch (e) {
      URL.revokeObjectURL(url);
      setLocalError(e instanceof Error ? e.message : "Gambar tidak bisa dibaca.");
    }
  }

  async function confirmCrop() {
    if (!source || !area) return;
    await emit(source.img, area);
    setCropping(false);
  }

  const shownError = localError ?? error;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">Gambar preview {hasImage ? "" : <span className="text-red-300">*</span>}</span>
        <span className="text-xs text-muted">Ukuran ideal 1200 × 630 px</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        aria-label="Pilih gambar"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {cropping && source ? (
        <div className="space-y-3 rounded-xl border border-accent/40 bg-background p-3">
          <p className="flex items-center gap-2 text-sm text-accent">
            <Crop className="size-4" aria-hidden /> Rasio gambar belum 1.91:1. Geser dan zoom untuk memotong.
          </p>
          <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-lg bg-black">
            <Cropper
              image={source.url}
              crop={crop}
              zoom={zoom}
              aspect={OG_RATIO}
              minZoom={1}
              maxZoom={4}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              restrictPosition
            />
          </div>
          <label className="flex items-center gap-3 text-sm text-muted">
            Zoom
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#a3e635]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setCropping(false);
                setSource(null);
              }}
              className="rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-muted hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmCrop}
              disabled={!area || busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Pakai potongan ini
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-dashed border-border px-4 py-2.5 text-sm font-medium transition hover:border-accent/60 hover:text-accent disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
            {hasImage ? "Ganti gambar" : "Pilih gambar"}
          </button>
          {source && (
            <button
              type="button"
              onClick={() => setCropping(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted hover:text-foreground"
            >
              <Crop className="size-4" aria-hidden /> Atur potongan
            </button>
          )}
        </div>
      )}

      <p className="text-xs text-muted">JPG, PNG, atau WEBP, maks 5 MB. Otomatis jadi 1200 × 630 JPEG.</p>
      {shownError && <p className="text-sm text-red-300">{shownError}</p>}
    </div>
  );
}
