/**
 * Netlify Scheduled Function: query ringan ke Supabase tiap 2 hari
 * supaya project Supabase free tier tidak di-pause karena tidak aktif
 * (kalau ter-pause, semua link share ikut mati).
 *
 * Jadwal: 20:00 UTC (03:00 WIB) setiap 2 hari. Bisa dijalankan manual dari
 * Netlify → Logs → Functions → keep-alive → "Run now".
 */
export default async function keepAlive(): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("keep-alive: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi");
    return new Response("env belum diisi", { status: 500 });
  }

  const res = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/settings?select=id&limit=1`, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`keep-alive: Supabase membalas ${res.status}`, body.slice(0, 200));
    return new Response(`gagal ${res.status}`, { status: 502 });
  }
  console.log("keep-alive: ok", new Date().toISOString());
  return new Response("ok");
}

export const config = {
  schedule: "0 20 */2 * *",
};
