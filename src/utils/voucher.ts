/**
 * Aturan voucher bundling.
 *
 * Daftar voucher datang dari tab "Voucher" dan "Isi Free" di Proyeksi Harga
 * (lewat Apps Script). Voucher hanya cocok kalau dua paketnya ada di invoice,
 * masing-masing 1, tanpa paket lain dari kelompok voucher (campur CP dan MC,
 * atau beda ukuran, tidak dapat voucher).
 */
import { InvoiceItem, PriceItem, getPriceByName, normalizeNama } from "../types/invoice";
import type { Voucher } from "./hargaApi";

export interface ItemDipilih {
  name: string;
  qty: number;
}

function hitungQty(items: ItemDipilih[]): Map<string, number> {
  const m = new Map<string, number>();
  items.forEach((it) => {
    if (!it.name) return;
    const k = normalizeNama(it.name);
    m.set(k, (m.get(k) || 0) + Math.max(1, it.qty));
  });
  return m;
}

/** Voucher yang syaratnya terpenuhi oleh item sekarang, atau null */
export function cariVoucherCocok(items: ItemDipilih[], daftar: Voucher[]): Voucher | null {
  const qty = hitungQty(items);
  const semuaPaket = new Set(daftar.flatMap((v) => v.item.map(normalizeNama)));
  return (
    daftar.find((v) => {
      const butuh = v.item.map(normalizeNama);
      if (!butuh.every((n) => qty.get(n) === 1)) return false;
      return [...qty.keys()].every((n) => butuh.includes(n) || !semuaPaket.has(n));
    }) ?? null
  );
}

/** Alasan kode yang diketik admin belum bisa dipakai */
export function alasanTidakCocok(kode: string, items: ItemDipilih[], daftar: Voucher[]): string {
  const punya = daftar.filter((v) => v.kode === kode);
  if (punya.length === 0) return `Kode ${kode} tidak ada. Cek lagi ejaannya.`;
  const qty = hitungQty(items);
  const semuaPaket = new Set(daftar.flatMap((v) => v.item.map(normalizeNama)));
  const dipilih = [...qty.keys()].filter((n) => semuaPaket.has(n));
  if (dipilih.length === 1 && qty.get(dipilih[0]) === 1) {
    const v = punya.find((p) => p.item.some((n) => normalizeNama(n) === dipilih[0]));
    const kurang = v?.item.find((n) => normalizeNama(n) !== dipilih[0]);
    if (kurang) return `${kode} khusus bundling Makkah + Madinah. Tambahkan ${kurang} dulu.`;
  }
  return `${kode} berlaku untuk 1 paket Makkah + 1 paket Madinah dengan jenis dan ukuran yang sama, contoh ${punya[0].item.join(" + ")}.`;
}

export interface HasilVoucher {
  /** Item form ditambah item free dari voucher */
  items: InvoiceItem[];
  potongan: number;
}

/**
 * Gabungkan item free dan hitung potongannya. Potongan dihitung dari harga di
 * invoice, jadi dua paket voucher selalu jatuh tepat di harga akhir voucher.
 * Item lain (misal album) tetap ditagih harga normal.
 */
export function terapkanVoucher(items: ItemDipilih[], v: Voucher, priceList: PriceItem[]): HasilVoucher {
  const harga = (n: string) => getPriceByName(n, priceList) || 0;
  const namaFree = new Set(v.free.map((f) => normalizeNama(f.nama)));
  // "Free ..." yang sudah dipilih manual tidak dobel dengan bawaan voucher
  const sisa = items.filter(
    (it) => it.name && !(namaFree.has(normalizeNama(it.name)) && normalizeNama(it.name).startsWith("free "))
  );
  const baris = (name: string, qty: number, price: number): InvoiceItem => ({ name, qty, price, subtotal: price * qty });
  const free = v.free.map((f) => baris(f.nama, f.qty, f.harga));
  const nilaiNormal =
    v.item.reduce((n, nama) => n + harga(nama), 0) + free.reduce((n, f) => n + f.subtotal, 0);
  return {
    items: [...sisa.map((it) => baris(it.name, it.qty, harga(it.name))), ...free],
    potongan: Math.max(0, nilaiNormal - v.hargaAkhir),
  };
}

const POLA_CATATAN = /\bVoucher ([A-Z0-9]+)\b/;

/** Ditulis di kolom Catatan Log Invoice, supaya kebaca lagi saat bikin Receipt */
export function catatanVoucher(kode: string): string {
  return `Voucher ${kode}`;
}

export function kodeDariCatatan(catatan: string): string {
  return POLA_CATATAN.exec(catatan || "")?.[1] ?? "";
}
