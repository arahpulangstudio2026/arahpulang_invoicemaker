/**
 * Label tampilan untuk status diskon.
 *
 * Perhitungannya TIDAK ada di sini lagi. Semua hitungan margin dikerjakan
 * Apps Script di spreadsheet Proyeksi Harga, supaya angka HPP tidak pernah
 * ikut terkirim ke browser. File ini cuma menerjemahkan hasilnya jadi
 * tulisan dan warna.
 */

import { StatusDiskon } from "./hargaApi";

export const SKOR_MAKS = 10;

export const LABEL_STATUS: Record<
  StatusDiskon | "belum" | "gagal",
  { judul: string; kelas: string; bar: string }
> = {
  aman: {
    judul: "Aman",
    kelas: "border-emerald-200 bg-emerald-50 text-emerald-800",
    bar: "bg-emerald-500",
  },
  "di-bawah-batas": {
    judul: "Di bawah batas — diskusikan",
    kelas: "border-red-200 bg-red-50 text-red-800",
    bar: "bg-red-500",
  },
  "tidak-lengkap": {
    judul: "Belum bisa dinilai",
    kelas: "border-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-400",
  },
  belum: {
    judul: "Belum ada diskon",
    kelas: "border-slate-200 bg-slate-50 text-slate-600",
    bar: "bg-slate-300",
  },
  gagal: {
    judul: "Status tidak bisa diambil",
    kelas: "border-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-400",
  },
};

export function formatSkor(skor: number | null): string {
  if (skor === null) return "-";
  return skor.toFixed(1).replace(".", ",");
}
