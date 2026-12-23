/**
 * Penghubung ke Apps Script "Pelayan Harga" di spreadsheet Proyeksi Harga.
 *
 * Kenapa lewat sini, bukan baca sheet langsung:
 *   - HPP (modal) tidak pernah dikirim ke browser. Perhitungan status
 *     diskon dikerjakan di Apps Script, website cuma menerima hasilnya.
 *   - PIN tidak ditanam di kode. Admin mengetiknya sekali, disimpan
 *     di browser masing-masing.
 */

export const HARGA_API_URL =
  "https://script.google.com/macros/s/AKfycbz9guYYl6W1GH7gj9OjvO1Xteg1_Mnv-w315thEwqaIA4eIhf54q1IOuuGo0kys0-b5/exec";

const PIN_KEY = "arahpulang_pin_harga";
const TIMEOUT_MS = 15000;

/* ===== PIN ===== */

let pinMemori = "";

export function ambilPin(): string {
  try {
    return localStorage.getItem(PIN_KEY) || pinMemori;
  } catch {
    return pinMemori;
  }
}

export function simpanPin(pin: string): void {
  pinMemori = pin.trim();
  try {
    localStorage.setItem(PIN_KEY, pinMemori);
  } catch {
    // mode privat: cukup di memori selama halaman terbuka
  }
}

export function hapusPin(): void {
  pinMemori = "";
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    // abaikan
  }
}

/** Kabari seluruh halaman bahwa PIN ditolak / baru disimpan. */
export const EVENT_PIN_DITOLAK = "arahpulang:pin-ditolak";
export const EVENT_PIN_DISIMPAN = "arahpulang:pin-disimpan";

/**
 * Cek PIN ke Apps Script SEBELUM disimpan.
 * true = PIN benar, false = PIN salah. Gagal jaringan dilempar sebagai error.
 */
export async function cekPin(pin: string): Promise<boolean> {
  const q = new URLSearchParams({ action: "harga", pin: pin.trim() });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${HARGA_API_URL}?${q.toString()}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.ok) return true;
    if (data?.pesan === "PIN salah") return false;
    throw new Error(data?.pesan || "Jawaban tidak dikenal");
  } finally {
    clearTimeout(timer);
  }
}

/* ===== Pemanggil dasar ===== */

async function panggil(params: Record<string, string>, signal?: AbortSignal): Promise<any> {
  const pin = ambilPin();
  if (!pin) throw new Error("PIN belum diisi");

  const q = new URLSearchParams({ ...params, pin });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const batal = () => ctrl.abort();
  signal?.addEventListener("abort", batal);

  try {
    const res = await fetch(`${HARGA_API_URL}?${q.toString()}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data?.ok) {
      if (data?.pesan === "PIN salah") {
        hapusPin();
        try {
          window.dispatchEvent(new Event(EVENT_PIN_DITOLAK));
        } catch {
          // abaikan
        }
        throw new Error("PIN salah");
      }
      throw new Error(data?.pesan || "Permintaan ditolak");
    }
    return data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", batal);
  }
}

/* ===== 1) Daftar harga ===== */

export interface ItemHarga {
  nama: string;
  harga: number;
}

export async function ambilDaftarHarga(signal?: AbortSignal): Promise<ItemHarga[]> {
  const data = await panggil({ action: "harga" }, signal);
  const items = (data.items || []) as ItemHarga[];
  // Baris tanpa harga (misal "Customize") tidak dipakai sebagai item berharga.
  return items.filter((it) => it && it.nama && it.harga > 0);
}

/* ===== 2) Cek diskon ===== */

export type StatusDiskon = "aman" | "di-bawah-batas" | "tidak-lengkap";

export interface HasilCekDiskon {
  status: StatusDiskon;
  skor: number | null;
  bundling: boolean;
  totalNormal: number;
  potongan: number;
  pesan?: string;
}

export async function cekDiskonApi(
  items: { nama: string; qty: number; harga: number }[],
  hargaAkhir: number,
  signal?: AbortSignal
): Promise<HasilCekDiskon> {
  const data = await panggil(
    {
      action: "cekdiskon",
      hargaAkhir: String(Math.round(hargaAkhir)),
      items: JSON.stringify(items),
    },
    signal
  );
  return {
    status: data.status as StatusDiskon,
    skor: typeof data.skor === "number" ? data.skor : null,
    bundling: !!data.bundling,
    totalNormal: Number(data.totalNormal) || 0,
    potongan: Number(data.potongan) || 0,
    pesan: data.pesan,
  };
}

/* ===== 3) Voucher bundling ===== */

export interface Voucher {
  kode: string;
  paket: string;
  /** Dua paket yang harus ada di invoice */
  item: string[];
  hargaAkhir: number;
  free: { nama: string; qty: number; harga: number }[];
}

export async function ambilVoucher(signal?: AbortSignal): Promise<Voucher[]> {
  const data = await panggil({ action: "voucher" }, signal);
  // Apps Script lama belum kenal action ini, jawabannya tidak berisi daftar voucher
  if (!Array.isArray(data.voucher)) throw new Error("Voucher belum dipasang di Apps Script");
  return (data.voucher as Voucher[]).filter(
    (v) => v && v.kode && v.item?.length === 2 && v.hargaAkhir > 0 && Array.isArray(v.free)
  );
}
