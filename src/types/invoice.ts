export interface PriceItem {
  name: string;
  price: number;
}

export interface InvoiceItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export type PaymentType = "DP" | "Full Payment";

export interface InvoiceData {
  invoiceNumber: string;
  receiptNumber: string;
  clientName: string;
  date: string;
  paymentType: PaymentType;
  items: InvoiceItem[];
  /** Total semua potongan, termasuk voucher */
  discount: number;
  voucherKode?: string;
  voucherPotongan?: number;
  amountPaid: number;
  previousDP?: number;
  /** Invoice DP: nominal DP yang harus dibayar (50% dari total) */
  dpDue?: number;
  subtotal: number;
  total: number;
  remaining: number;
  note: string;
}

/** Baris potongan untuk ringkasan, preview, dan PDF: voucher dan diskon biasa dipisah */
export function rincianDiskon(
  d: Pick<InvoiceData, "discount" | "voucherKode" | "voucherPotongan">
): { label: string; nilai: number }[] {
  if (!d.voucherKode) return [{ label: "Diskon", nilai: d.discount }];
  const potongan = d.voucherPotongan ?? d.discount;
  const baris = [{ label: `Voucher ${d.voucherKode}`, nilai: potongan }];
  if (d.discount > potongan) baris.push({ label: "Diskon tambahan", nilai: d.discount - potongan });
  return baris;
}

export const DEFAULT_PRICE_LIST: PriceItem[] = [
  { name: "Single Mecca", price: 2300000 },
  { name: "Couple Mecca", price: 2400000 },
  { name: "Family Mecca", price: 2900000 },
  { name: "Big Family Mecca", price: 3200000 },
  { name: "Single Madina", price: 2300000 },
  { name: "Couple Madina", price: 2400000 },
  { name: "Family Madina", price: 2900000 },
  { name: "Big Family Madina", price: 3250000 },
  { name: "Add Video", price: 300000 },
  { name: "Storyboard", price: 100000 },
  { name: "Photo 20", price: 100000 },
  { name: "Add 30 Foto Edit", price: 250000 },
  { name: "Add 50 Foto Edit", price: 350000 },
];

/** Samakan penulisan nama paket: spasi dobel dan beda huruf besar-kecil diabaikan */
export function normalizeNama(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}


/* ===== Daftar harga dari Google Sheets ===== */

// Link "Publikasikan ke web" (format CSV) dari Google Sheet "Harga Arah Pulang".
// Kolom A = Paket, kolom B = Harga, kolom C = HPP (opsional). Baris 1 adalah judul kolom.
import { ambilDaftarHarga } from "../utils/hargaApi";

/** Tidak dipakai lagi sejak harga diambil lewat Apps Script. Disimpan untuk rujukan. */
export const PRICE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSgUoyBA5kHKGl4SCF5hAytdY2eyYWwczk5hn1SCKw0YQYCcnGaKW2v-trX8uvdg04x87POPhpHBooa/pub?gid=0&single=true&output=csv";

const CACHE_KEY = "invoice_price_list_sheet_cache";

export type PriceSource = "sheet" | "cache" | "default";

export interface PriceListResult {
  list: PriceItem[];
  source: PriceSource;
  /** Waktu terakhir harga berhasil diambil dari Google Sheet (ms) */
  fetchedAt?: number;
}

/** Pecah satu baris CSV, termasuk nilai yang diapit tanda kutip ("Rp2.300.000") */
function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

/** "Rp2.300.000" / "2,300,000" / "2300000" / "Rp2.300.000,00" -> 2300000 */
function parseAngka(raw: string): number {
  return parseInt(raw.replace(/[.,]\d{1,2}\s*$/, "").replace(/\D/g, ""), 10);
}

/** Ubah isi CSV Google Sheet menjadi daftar harga. Baris yang tidak lengkap dilewati. */
export function parsePriceCsv(csv: string): PriceItem[] {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  const result: PriceItem[] = [];
  const seen = new Set<string>();
  lines.forEach((line, index) => {
    const [nameRaw = "", priceRaw = ""] = parseCsvLine(line);
    const name = nameRaw.trim();
    // Lewati baris judul kolom
    if (index === 0 && name.toLowerCase() === "paket") return;
    const price = parseAngka(priceRaw);
    if (!name || !price || price <= 0) return;
    const key = normalizeNama(name);
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ name, price });
  });
  return result;
}

function readCache(): PriceListResult | null {
  try {
    const stored = localStorage.getItem(CACHE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed?.list) && parsed.list.length > 0) {
      return { list: parsed.list, source: "cache", fetchedAt: parsed.fetchedAt };
    }
  } catch {
    // abaikan
  }
  return null;
}

/** Harga awal saat aplikasi dibuka: harga terakhir yang tersimpan, atau harga bawaan */
export function loadInitialPriceList(): PriceListResult {
  return readCache() ?? { list: [...DEFAULT_PRICE_LIST], source: "default" };
}

/** Ambil harga terbaru dari Google Sheet. Kalau gagal, pakai harga terakhir yang tersimpan. */
export async function fetchPriceList(): Promise<PriceListResult> {
  try {
    const dari = await ambilDaftarHarga();
    const list: PriceItem[] = dari.map((it) => ({ name: it.nama, price: it.harga }));
    if (list.length === 0) throw new Error("Daftar harga kosong");
    const fetchedAt = Date.now();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ list, fetchedAt }));
    } catch {
      // abaikan (misalnya mode private)
    }
    return { list, source: "sheet", fetchedAt };
  } catch {
    return loadInitialPriceList();
  }
}

export function getPriceByName(name: string, priceList: PriceItem[]): number | undefined {
  const item = priceList.find((p) => normalizeNama(p.name) === normalizeNama(name));
  return item?.price;
}

export function formatRupiah(amount: number): string {
  return "Rp" + amount.toLocaleString("id-ID");
}

export function formatRupiahInput(value: string): string {
  const num = parseInt(value.replace(/\D/g, ""), 10);
  if (isNaN(num)) return "";
  return num.toLocaleString("id-ID");
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `INV-${y}${m}${d}-${rand}`;
}

export function generateReceiptNumber(invoiceNumber: string): string {
  return invoiceNumber.replace("INV-", "RCP-");
}

/** Tanggal hari ini sesuai jam perangkat (WIB di Indonesia), format YYYY-MM-DD */
export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Pecah "YYYY-MM-DD" tanpa konversi zona waktu */
function splitDate(dateStr: string): { y: number; m: number; d: number } {
  const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
  return { y, m, d };
}

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** "2026-11-15" -> "15 November 2026" */
export function formatTanggal(dateStr: string): string {
  const { y, m, d } = splitDate(dateStr);
  if (!y || !m || !d) return dateStr;
  return `${d} ${BULAN[m - 1]} ${y}`;
}

export function generateFileName(
  docType: "INV" | "RCP",
  paymentType: PaymentType,
  clientName: string,
  dateStr: string
): string {
  const payCode = paymentType === "Full Payment" ? "FP" : "DP";
  const { y, m, d } = splitDate(dateStr);
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  const yy = String(y).slice(-2);
  const safeName = clientName.replace(/[^a-zA-Z0-9]/g, "");
  return `${docType}${payCode}-${safeName}-${dd}${mm}${yy}`;
}
