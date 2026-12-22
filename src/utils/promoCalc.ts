// Kalkulator Diskon — mengikuti tab "Promo Calc" di sheet Proyeksi Harga.
//
// Alurnya sama dengan di sheet:
//   Harga Jual Normal  = jumlah harga jual semua item
//   Total HPP          = jumlah harga modal semua item
//   Potongan           = dari Harga Akhir (Rp) atau Diskon (%)
//   Harga Jual Diskon  = Normal - Potongan
//   Profit Margin      = (Harga - HPP) / Harga
//   Status & skor      = posisi margin sesudah diskon di dalam range target

export interface RangeTarget {
  lo: number;
  hi: number;
}

/** Target margin. Acuannya kolom Target Profit di tab Pricing: satuan 22%, bundling 20%. */
export const RANGE_SATUAN: RangeTarget = { lo: 0.22, hi: 0.235 };
export const RANGE_BUNDLING: RangeTarget = { lo: 0.205, hi: 0.22 };

export const SKOR_MAKS = 10;
/** Skor pas di pinggir range. Tengah range = 10, makin ke pinggir makin turun. */
export const SKOR_DI_TEPI = 7.5;

export type StatusPromo = "approved" | "diskusikan" | "terlalu-tinggi";

export interface ItemPromo {
  name: string;
  qty: number;
  /** Harga jual satuan */
  price: number;
  /** Harga modal satuan. Kosong = HPP belum diketahui. */
  modal?: number;
}

export interface RingkasanItem {
  hargaNormal: number;
  totalHpp: number;
  /** Nama item yang harga modalnya tidak ketemu */
  tanpaHpp: string[];
}

export function ringkasItem(items: ItemPromo[]): RingkasanItem {
  const tanpaHpp: string[] = [];
  let hargaNormal = 0;
  let totalHpp = 0;
  items.forEach((it) => {
    const qty = Math.max(1, it.qty);
    hargaNormal += it.price * qty;
    if (it.modal === undefined) {
      if (!tanpaHpp.includes(it.name)) tanpaHpp.push(it.name);
    } else {
      totalHpp += it.modal * qty;
    }
  });
  return { hargaNormal, totalHpp, tanpaHpp };
}

/**
 * Skor 0 sampai 10. Tengah range = 10, pinggir range = 7,5, lalu terus turun
 * di luar range sampai 0. Dibuat bertahap supaya naik-turun harga sedikit
 * tidak kelihatan seperti lompat dari aman ke tidak aman.
 */
export function hitungSkor(margin: number | null, range: RangeTarget): number | null {
  if (margin === null) return null;
  const tengah = (range.lo + range.hi) / 2;
  const separuh = (range.hi - range.lo) / 2;
  if (separuh <= 0) return null;
  const jarak = Math.abs(margin - tengah) / separuh;
  const turunPerLangkah = SKOR_MAKS - SKOR_DI_TEPI;
  const skor =
    jarak <= 1 ? SKOR_MAKS - turunPerLangkah * jarak : SKOR_DI_TEPI - turunPerLangkah * (jarak - 1);
  return Math.max(0, Math.min(SKOR_MAKS, skor));
}

export interface HasilPromo {
  hargaNormal: number;
  totalHpp: number;
  potongan: number;
  hargaDiskon: number;
  /** Potongan dibagi harga normal */
  persenDiskon: number;
  marginSebelum: number;
  /** null kalau harga setelah diskon 0 atau minus */
  marginSesudah: number | null;
  profitSebelum: number;
  profitSesudah: number;
  range: RangeTarget;
  bundling: boolean;
  skor: number | null;
  status: StatusPromo;
}

/**
 * @param jumlahPaket Banyaknya paket utama (add-on tidak dihitung).
 *        2 paket atau lebih dihitung bundling, targetnya lebih rendah.
 */
export function hitungPromo(
  hargaNormal: number,
  totalHpp: number,
  potongan: number,
  jumlahPaket: number
): HasilPromo {
  const hargaDiskon = hargaNormal - potongan;
  const bundling = jumlahPaket >= 2;
  const range = bundling ? RANGE_BUNDLING : RANGE_SATUAN;
  const marginSebelum = hargaNormal > 0 ? (hargaNormal - totalHpp) / hargaNormal : 0;
  const marginSesudah = hargaDiskon > 0 ? (hargaDiskon - totalHpp) / hargaDiskon : null;

  // Toleransi kecil supaya margin yang pas di batas tidak terlempar keluar
  // gara-gara pembulatan desimal komputer.
  const EPS = 1e-9;
  let status: StatusPromo;
  if (marginSesudah === null || marginSesudah < range.lo - EPS) status = "diskusikan";
  else if (marginSesudah <= range.hi + EPS) status = "approved";
  else status = "terlalu-tinggi";

  return {
    hargaNormal,
    totalHpp,
    potongan,
    hargaDiskon,
    persenDiskon: hargaNormal > 0 ? potongan / hargaNormal : 0,
    marginSebelum,
    marginSesudah,
    profitSebelum: hargaNormal - totalHpp,
    profitSesudah: hargaDiskon - totalHpp,
    range,
    bundling,
    skor: hitungSkor(marginSesudah, range),
    status,
  };
}

export const LABEL_STATUS: Record<StatusPromo, { judul: string; kelas: string; bar: string }> = {
  approved: {
    judul: "Approved",
    kelas: "bg-green-100 text-green-700 border-green-300",
    bar: "bg-green-500",
  },
  diskusikan: {
    judul: "Diskusikan!",
    kelas: "bg-red-100 text-red-700 border-red-300",
    bar: "bg-red-500",
  },
  "terlalu-tinggi": {
    judul: "Too High (Diskusikan)",
    kelas: "bg-amber-100 text-amber-800 border-amber-300",
    bar: "bg-amber-500",
  },
};

export function formatSkor(skor: number | null): string {
  if (skor === null) return "—";
  return skor.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
