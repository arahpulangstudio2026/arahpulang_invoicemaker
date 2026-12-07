// Kirim catatan setiap dokumen (Invoice / Receipt) ke sheet "Log Invoice" di Keuangan_2026.
// Penerimanya adalah Google Apps Script (Code.gs) yang di-deploy sebagai Web App.

/** 1) Tempel link Web App dari Apps Script di sini (berakhiran /exec) */
export const LOG_FINANCE_URL = "export const LOG_FINANCE_URL = "https://script.google.com/macros/s/AKfycbz4aX9j-KjCHmAYXG7ggqmwK4Ujcq_h5UhXBQro6pNAZrwUJiyirL0H9mBGlFECb5g/exec";";

/** 2) Harus SAMA dengan TOKEN di Code.gs */
const LOG_FINANCE_TOKEN = "ARAHPULANG-LOG-2026";

/** Batas waktu menunggu jawaban (15 detik) */
const TIMEOUT_MS = 15000;

export type JenisDokumen = "INVOICE-DP" | "RECEIPT-DP" | "INVOICE-FP" | "RECEIPT-FP";

export interface LogFinancePayload {
  jenisDokumen: JenisDokumen;
  tanggalDokumen: string; // YYYY-MM-DD
  namaKlien: string;
  paket: string; // dipisah koma
  addOn: string; // dipisah koma
  tanggalBooking: string; // YYYY-MM-DD
  hargaAwal: number;
  diskon: number;
  hargaAkhir: number;
  nominalDokumen: number;
  sisaTagihan: number;
  catatan: string;
  dibuatOleh: string;
}

export interface LogFinanceResult {
  ok: boolean;
  noDokumen?: string;
  error?: string;
}

/** Nama item yang dianggap Add-on (bukan paket utama) */
export function isAddOn(name: string): boolean {
  const n = name.trim().toLowerCase();
  return n.startsWith("add") || n === "storyboard" || n.startsWith("photo ");
}

/**
 * Ubah daftar item jadi teks dipisah koma.
 * Qty 2 ditulis 2x (misal "Couple Mecca, Couple Mecca") supaya sama dengan pola Log Penjualan.
 */
export function joinItems(items: { name: string; qty: number }[]): string {
  const out: string[] = [];
  items.forEach((it) => {
    for (let i = 0; i < Math.max(1, it.qty); i++) out.push(it.name.trim());
  });
  return out.join(", ");
}

export async function sendLogFinance(payload: LogFinancePayload): Promise<LogFinanceResult> {
  if (!LOG_FINANCE_URL.startsWith("https://")) {
    return { ok: false, error: "Link Log Finance belum diisi" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(LOG_FINANCE_URL, {
      method: "POST",
      // text/plain supaya tidak diblokir browser (CORS) oleh Google
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ token: LOG_FINANCE_TOKEN, ...payload }),
      signal: controller.signal,
    });
    const data = (await res.json()) as LogFinanceResult;
    return data && data.ok ? data : { ok: false, error: data?.error || "Gagal" };
  } catch (err) {
    return { ok: false, error: String(err) };
  } finally {
    clearTimeout(timer);
  }
}
