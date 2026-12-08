const HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * Rapikan input domain: buang https://, path, port, titik di akhir, huruf kecil.
 * "https://Racun.My.ID/p/x" → "racun.my.id". Null kalau bukan nama domain yang valid.
 */
export function normalizeDomain(raw: string): string | null {
  let s = raw.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  s = s.split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
  try {
    // Ubah domain ber-karakter non-ASCII ke bentuk punycode.
    s = new URL(`https://${s}`).hostname;
  } catch {
    return null;
  }
  return HOST_RE.test(s) ? s : null;
}
