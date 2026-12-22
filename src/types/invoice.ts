export interface PriceItem {
  name: string;
  price: number;
  /** Harga modal (HPP) satuan, dari kolom ke-3 sheet harga. Dipakai Kalkulator Diskon. */
  modal?: number;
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
  discount: number;
  amountPaid: number;
  previousDP?: number;
  /** Invoice DP: nominal DP yang harus dibayar (50% dari total) */
  dpDue?: number;
  subtotal: number;
  total: number;
  remaining: number;
  note: string;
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

/* ===== Harga modal (HPP) bawaan =====
 * Diambil dari tab "Pricing 2" kolom Capital di sheet Proyeksi Harga, 22 Desember 2026.
 * Hanya dipakai kalau sheet harga belum punya kolom HPP, supaya kalkulator tetap jalan.
 * Angka di sini TIDAK ikut berubah saat harga di sheet diubah.
 */
export const DEFAULT_MODAL_LIST: Record<string, number> = {
  "mc-single mecca": 770000,
  "mc-couple mecca": 820000,
  "mc-family mecca": 920000,
  "mc-big family mecca": 1020000,
  "cp-single mecca": 1250000,
  "cp-couple mecca": 1350000,
  "cp-family mecca": 1550000,
  "cp-big family mecca": 1750000,
  "mc-single madina": 770000,
  "mc-couple madina": 820000,
  "mc-family madina": 920000,
  "mc-big family madina": 1020000,
  "cp-single madina": 1250000,
  "cp-couple madina": 1350000,
  "cp-family madina": 1550000,
  "cp-big family madina": 1750000,
  "single mecca": 1200000,
  "couple mecca": 1300000,
  "family mecca": 1500000,
  "big family mecca": 1700000,
  "single madina": 1200000,
  "couple madina": 1300000,
  "family madina": 1500000,
  "big family madina": 1700000,
  "al-ula doc only": 3410000,
  "jabal single": 1350000,
  "jabal couple": 1450000,
  "jabal family": 1650000,
  "jabal big family": 1850000,
  "jabal single signature": 2450000,
  "jabal couple signature": 2550000,
  "jabal family signature": 2750000,
  "jabal big family signature": 2950000,
  "free photo edit 20": 30000,
  "free storyboard": 30000,
  "free memorial box": 50000,
  "free album": 360000,
  "add on video 60 detik": 100000,
  "add on 20 photo": 30000,
  "add on video 30 detik": 70000,
  "add on photo c": 30000,
  "add on video c": 100000,
  "add on photo d": 30000,
  "add on video d": 100000,
  "add on photo f": 30000,
  "add on video f": 100000,
  "add on photo g": 30000,
  "add on video g": 100000,
  "add people": 100000,
  "add people 2": 200000,
  "add people 3": 300000,
  "add people 4": 400000,
  "add people 12": 1200000,
  "wedding 1 fg": 2280000,
  "wedding 2 fg": 4940000,
  "umroh session": 1350000,
  album: 360000,
};

export type ModalSource = "sheet" | "default";

/** Sheet harga sudah punya kolom HPP? */
export function modalDariSheet(priceList: PriceItem[]): boolean {
  return priceList.some((p) => p.modal !== undefined && p.modal > 0);
}

export function getModalSource(priceList: PriceItem[]): ModalSource {
  return modalDariSheet(priceList) ? "sheet" : "default";
}

/** Harga modal satu item: dari sheet dulu, kalau tidak ada baru angka bawaan */
export function getModalByName(name: string, priceList: PriceItem[]): number | undefined {
  const key = normalizeNama(name);
  const item = priceList.find((p) => normalizeNama(p.name) === key);
  if (item?.modal !== undefined && item.modal > 0) return item.modal;
  return DEFAULT_MODAL_LIST[key];
}

/* ===== Daftar harga dari Google Sheets ===== */

// Link "Publikasikan ke web" (format CSV) dari Google Sheet "Harga Arah Pulang".
// Kolom A = Paket, kolom B = Harga, kolom C = HPP (opsional). Baris 1 adalah judul kolom.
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
    const [nameRaw = "", priceRaw = "", modalRaw = ""] = parseCsvLine(line);
    const name = nameRaw.trim();
    // Lewati baris judul kolom
    if (index === 0 && name.toLowerCase() === "paket") return;
    const price = parseAngka(priceRaw);
    if (!name || !price || price <= 0) return;
    const key = normalizeNama(name);
    if (seen.has(key)) return;
    seen.add(key);
    const modal = parseAngka(modalRaw);
    result.push(modal > 0 ? { name, price, modal } : { name, price });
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
    const res = await fetch(PRICE_SHEET_CSV_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = parsePriceCsv(await res.text());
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
