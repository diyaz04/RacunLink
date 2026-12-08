#!/usr/bin/env bash
# Cek satu link share RacunLink dari sudut pandang bot dan manusia.
#   bash scripts/check-link.sh https://racunlink.my.id/p/nama-produk-ab12
# Bot  : harus 200 + og:image (gambar idealnya < 300 KB supaya preview WA muncul).
# Orang: harus 302 dengan Location ke link affiliate.
# Catatan: cek "orang" memakai HEAD, jadi tidak tercatat sebagai klik.
set -euo pipefail

URL="${1:-}"
if [[ -z "$URL" ]]; then
  echo "Pakai: bash scripts/check-link.sh https://domain/p/slug" >&2
  exit 1
fi

BOT_UA="facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"
HUMAN_UA="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

meta() { grep -o "<meta property=\"$1\" content=\"[^\"]*\"" "$tmp" | head -1 | sed 's/.*content="//; s/"$//' || true; }

echo "== BOT (facebookexternalhit)"
status=$(curl -sS -A "$BOT_UA" -o "$tmp" -w "%{http_code}" "$URL")
echo "Status   : $status"
title=$(meta og:title)
image=$(meta og:image)
echo "og:title : ${title:-(tidak ada)}"
echo "og:url   : $(meta og:url)"
echo "og:image : ${image:-(tidak ada)}"
if [[ -n "$image" ]]; then
  img_info=$(curl -sS -o /dev/null -w "%{http_code} %{size_download}" "$image")
  img_status=${img_info% *}
  img_bytes=${img_info#* }
  img_kb=$(( img_bytes / 1024 ))
  note="OK"
  (( img_bytes > 300 * 1024 )) && note="TERLALU BESAR untuk WhatsApp (> 300 KB)"
  [[ "$img_status" != "200" ]] && note="gambar tidak bisa dibuka"
  echo "Gambar   : $img_status, ${img_kb} KB — $note"
fi

echo
echo "== ORANG (browser HP)"
curl -sS -I -A "$HUMAN_UA" "$URL" | tr -d '\r' | grep -iE "^HTTP/|^location:|^cache-control:" || true

echo
if [[ "$status" == "200" && -n "$image" ]]; then echo "Bot   : LULUS"; else echo "Bot   : GAGAL"; fi
if curl -sS -I -A "$HUMAN_UA" -o /dev/null -w "%{http_code}" "$URL" | grep -q "^302$"; then
  echo "Orang : LULUS (302)"
else
  echo "Orang : GAGAL (bukan 302)"
fi
