// Pengecekan sebelum dokumen dibuat / dikirim ke Log Finance.

/** Nama lengkap = minimal 2 kata yang mengandung huruf */
export function isNamaLengkap(nama: string): boolean {
  return nama.trim().split(/\s+/).filter((k) => /\p{L}/u.test(k)).length >= 2;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
/** Urutan item tidak berpengaruh: "A, B" sama dengan "B, A" */
const normItems = (s: string) => s.split(",").map(norm).filter(Boolean).sort().join(",");

export interface DokumenKunci {
  jenisDokumen: string;
  namaKlien: string;
  paket: string;
  addOn: string;
  nominalDokumen: number;
}

/** Dokumen yang sudah ada di log dengan klien, jenis, item, dan nominal yang sama */
export function cariDobel<T extends DokumenKunci>(baru: DokumenKunci, log: T[]): T | null {
  return (
    log.find(
      (r) =>
        r.jenisDokumen === baru.jenisDokumen &&
        norm(r.namaKlien) === norm(baru.namaKlien) &&
        normItems(`${r.paket},${r.addOn}`) === normItems(`${baru.paket},${baru.addOn}`) &&
        r.nominalDokumen === baru.nominalDokumen
    ) ?? null
  );
}

/** Selisih kecil di atas tagihan biasanya biaya admin bank (Rp2.500 / Rp6.500) */
const MAKS_BIAYA_ADMIN = 10000;

export function peringatanNominalDP(
  terbayar: number,
  tagihan: number,
  rupiah: (n: number) => string
): string | null {
  if (terbayar <= 0 || tagihan <= 0 || terbayar === tagihan) return null;
  const selisih = terbayar - tagihan;
  if (selisih > 0 && selisih <= MAKS_BIAYA_ADMIN) {
    return `Lebih ${rupiah(selisih)} dari tagihan DP ${rupiah(tagihan)}. Kemungkinan biaya admin bank ikut terhitung. Isi "Nominal", bukan "Total Transaksi", dari bukti transfer.`;
  }
  return `Beda ${rupiah(Math.abs(selisih))} dari tagihan DP ${rupiah(tagihan)}. Pastikan sesuai bukti transfer.`;
}

/** Pilihan bulan untuk klien yang belum punya tanggal pasti. Nilainya tanggal 01. */
export function pilihanBulan(hariIni: string, jumlah = 18): string[] {
  const [y, m] = hariIni.split("-").map(Number);
  return Array.from({ length: jumlah }, (_, i) => {
    const total = y * 12 + (m - 1) + i;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
  });
}
