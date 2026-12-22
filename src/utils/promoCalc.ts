// Kalkulator Diskon — mengikuti tab "Promo Calc" di sheet Proyeksi Harga.
//
// Alurnya sama dengan di sheet:
//   Harga Jual Normal  = jumlah harga jual semua item
//   Total HPP          = jumlah harga modal semua item
//   Potongan           = dari Harga Akhir (Rp) atau Diskon (%)
//   Harga Jual Diskon  = Normal - Potongan
//   Profit Margin      = (Harga - HPP) / Harga
//   Status             = margin sesudah diskon dibandingkan target

/** Target margin minimal, dari blok "PROMO CALCULATOR ADMIN" di Promo Calc */
export const TARGET_BUNDLE = 0.23;
export const TARGET_ALA_CARTE = 0.28;
/** Di sheet: margin <= target + 3% masih "Approved" */
export const TOLERANSI_DI_ATAS_TARGET = 0.03;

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
  deviasiMargin: number | null;
  profitSebelum: number;
  profitSesudah: number;
  target: number;
  status: StatusPromo;
}

/**
 * @param jumlahPaket Banyaknya paket utama (add-on tidak dihitung).
 *        2 paket atau lebih memakai target bundling yang lebih rendah.
 */
export function hitungPromo(
  hargaNormal: number,
  totalHpp: number,
  potongan: number,
  jumlahPaket: number
): HasilPromo {
  const hargaDiskon = hargaNormal - potongan;
  const target = jumlahPaket >= 2 ? TARGET_BUNDLE : TARGET_ALA_CARTE;
  const marginSebelum = hargaNormal > 0 ? (hargaNormal - totalHpp) / hargaNormal : 0;
  const marginSesudah = hargaDiskon > 0 ? (hargaDiskon - totalHpp) / hargaDiskon : null;

  let status: StatusPromo;
  if (marginSesudah === null || marginSesudah < target) status = "diskusikan";
  else if (marginSesudah <= target + TOLERANSI_DI_ATAS_TARGET) status = "approved";
  else status = "terlalu-tinggi";

  return {
    hargaNormal,
    totalHpp,
    potongan,
    hargaDiskon,
    persenDiskon: hargaNormal > 0 ? potongan / hargaNormal : 0,
    marginSebelum,
    marginSesudah,
    deviasiMargin: marginSesudah === null ? null : marginSesudah - marginSebelum,
    profitSebelum: hargaNormal - totalHpp,
    profitSesudah: hargaDiskon - totalHpp,
    target,
    status,
  };
}

export const LABEL_STATUS: Record<StatusPromo, { judul: string; kelas: string }> = {
  approved: { judul: "Approved", kelas: "bg-green-100 text-green-700 border-green-300" },
  diskusikan: { judul: "Diskusikan!", kelas: "bg-red-100 text-red-700 border-red-300" },
  "terlalu-tinggi": { judul: "Too High (Diskusikan)", kelas: "bg-amber-100 text-amber-800 border-amber-300" },
};

export function formatPersen(v: number | null, digit = 2): string {
  if (v === null || !isFinite(v)) return "—";
  return `${(v * 100).toLocaleString("id-ID", { minimumFractionDigits: digit, maximumFractionDigits: digit })}%`;
}
