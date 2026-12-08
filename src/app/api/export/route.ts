import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { addDays, parseRange } from "@/lib/range";

/**
 * GET /api/export?range=30 | ?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Unduh klik dalam rentang (WIB) sebagai Excel: sheet "Ringkasan" + "Detail Klik".
 * Wajib login sebagai admin (RLS juga menyaring data ke admin saja).
 */

const CHUNK = 1000;
const MAX_DETAIL_ROWS = 200_000;
const SOURCE_LABEL: Record<string, string> = { fb: "Facebook", wa: "WhatsApp", direct: "Langsung" };

type StatRow = { product_id: string; total: number; unique_clicks: number; fb: number; wa: number; direct: number };
type ProductRow = { id: string; name: string; category: { name: string } | null };
type ClickRow = { id: number; created_at: string; product_id: string | null; source: string; referer: string | null };

const wibFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** Waktu WIB sebagai Date "naif" (komponen UTC = jam WIB) supaya Excel menampilkannya apa adanya. */
function wibDate(iso: string): Date {
  return new Date(`${wibFmt.format(new Date(iso)).replace(" ", "T")}Z`);
}

function json(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return json(401, "Belum login.");

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (!admin) return json(403, "Bukan admin.");

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const range = parseRange(params);
  const fromIso = new Date(`${range.from}T00:00:00+07:00`).toISOString();
  const toIso = new Date(`${addDays(range.to, 1)}T00:00:00+07:00`).toISOString();

  const [stats, products] = await Promise.all([
    supabase.rpc("product_click_stats", { p_from: range.from, p_to: range.to }),
    supabase.from("products").select("id, name, category:categories(name)").order("name").returns<ProductRow[]>(),
  ]);
  if (stats.error || products.error) {
    console.error("export", stats.error ?? products.error);
    return json(500, "Gagal mengambil data. Pastikan migrasi 002_stats.sql sudah dijalankan.");
  }

  // Detail klik, diambil bertahap (keyset pagination by id).
  const clicks: ClickRow[] = [];
  let lastId = 0;
  for (;;) {
    const { data, error } = await supabase
      .from("clicks")
      .select("id, created_at, product_id, source, referer")
      .gte("created_at", fromIso)
      .lt("created_at", toIso)
      .gt("id", lastId)
      .order("id", { ascending: true })
      .limit(CHUNK)
      .returns<ClickRow[]>();
    if (error) {
      console.error("export clicks", error);
      return json(500, "Gagal mengambil detail klik.");
    }
    clicks.push(...data);
    if (data.length < CHUNK || clicks.length >= MAX_DETAIL_ROWS) break;
    lastId = data[data.length - 1].id;
  }

  const statMap = new Map((stats.data as StatRow[]).map((s) => [s.product_id, s]));
  const nameMap = new Map(products.data.map((p) => [p.id, p.name]));

  const wb = new ExcelJS.Workbook();
  wb.creator = "RacunLink";
  wb.created = new Date();

  // ---------- Sheet 1: Ringkasan ----------
  const summary = wb.addWorksheet("Ringkasan", { views: [{ state: "frozen", ySplit: 1 }] });
  summary.columns = [
    { header: "Nama produk", key: "name" },
    { header: "Kategori", key: "category" },
    { header: "Total klik", key: "total" },
    { header: "Klik unik", key: "unique" },
    { header: "Facebook", key: "fb" },
    { header: "WhatsApp", key: "wa" },
    { header: "Langsung", key: "direct" },
  ];
  const summaryRows = products.data.map((p) => {
    const s = statMap.get(p.id);
    return {
      name: p.name,
      category: p.category?.name ?? "",
      total: Number(s?.total ?? 0),
      unique: Number(s?.unique_clicks ?? 0),
      fb: Number(s?.fb ?? 0),
      wa: Number(s?.wa ?? 0),
      direct: Number(s?.direct ?? 0),
    };
  });
  summaryRows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "id"));
  summary.addRows(summaryRows);

  // ---------- Sheet 2: Detail Klik ----------
  const detail = wb.addWorksheet("Detail Klik", { views: [{ state: "frozen", ySplit: 1 }] });
  detail.columns = [
    { header: "Waktu (WIB)", key: "time", style: { numFmt: "yyyy-mm-dd hh:mm:ss" } },
    { header: "Produk", key: "product" },
    { header: "Sumber", key: "source" },
    { header: "Referer", key: "referer" },
  ];
  detail.addRows(
    clicks.map((c) => ({
      time: wibDate(c.created_at),
      product: (c.product_id && nameMap.get(c.product_id)) || "(produk dihapus)",
      source: SOURCE_LABEL[c.source] ?? c.source,
      referer: c.referer ?? "",
    })),
  );

  for (const ws of [summary, detail]) {
    ws.getRow(1).font = { bold: true };
    ws.columns.forEach((col) => {
      let max = String(col.header ?? "").length;
      col.eachCell?.({ includeEmpty: false }, (cell, rowNumber) => {
        if (rowNumber === 1) return;
        const v = cell.value;
        const len = v instanceof Date ? 19 : String(v ?? "").length;
        if (len > max) max = len;
      });
      col.width = Math.min(60, Math.max(10, max + 2));
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `racunlink-klik-${range.from}-${range.to}.xlsx`;
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
