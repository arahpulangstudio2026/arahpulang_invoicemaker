import { useEffect, useRef, useState } from "react";
import { InvoiceItem, formatRupiah, formatRupiahInput } from "../types/invoice";
import { LABEL_STATUS, formatSkor, SKOR_MAKS } from "../utils/promoCalc";
import { cekDiskonApi, HasilCekDiskon } from "../utils/hargaApi";
import { isAddOn } from "../utils/logFinance";
import NumInput from "./NumInput";

type Mode = "rp" | "persen";

const JEDA_MS = 600;

/* ===== Kalkulator Diskon =====
 * Admin cuma lihat Total Awal, Potongan, Total Akhir, Status, dan skor 0-10.
 * Status dihitung di Apps Script memakai HPP; angka HPP dan marginnya tidak
 * pernah dikirim ke browser.
 */
export default function DiscountCalculator({
  items,
  discount,
  onChangeDiscount,
}: {
  items: InvoiceItem[];
  discount: number;
  onChangeDiscount: (rp: number) => void;
}) {
  const [mode, setMode] = useState<Mode>("rp");
  const [hargaAkhirStr, setHargaAkhirStr] = useState("");
  const [persenStr, setPersenStr] = useState("");
  const [hasil, setHasil] = useState<HasilCekDiskon | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const hargaNormal = items.reduce((n, it) => n + it.price * Math.max(1, it.qty), 0);
  const hargaAkhir = Math.max(0, hargaNormal - discount);
  const jumlahPaket = items
    .filter((it) => !isAddOn(it.name))
    .reduce((n, it) => n + Math.max(1, it.qty), 0);

  const kunci = JSON.stringify({
    i: items.map((it) => [it.name, it.qty, it.price]),
    d: discount,
  });

  /* Tanya status ke Apps Script, ditahan sebentar supaya tidak tiap ketikan */
  useEffect(() => {
    abortRef.current?.abort();
    if (items.length === 0 || hargaNormal <= 0 || discount <= 0) {
      setHasil(null);
      setGalat(null);
      setMemuat(false);
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setMemuat(true);
    const t = setTimeout(async () => {
      try {
        const r = await cekDiskonApi(
          items.map((it) => ({ nama: it.name, qty: Math.max(1, it.qty), harga: it.price })),
          hargaAkhir,
          ctrl.signal
        );
        if (!ctrl.signal.aborted) {
          setHasil(r);
          setGalat(null);
        }
      } catch (e: any) {
        if (!ctrl.signal.aborted) {
          setHasil(null);
          setGalat(e?.message === "PIN belum diisi" ? "PIN belum diisi" : "Tidak bisa menghubungi sheet");
        }
      } finally {
        if (!ctrl.signal.aborted) setMemuat(false);
      }
    }, JEDA_MS);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);

  const gantiMode = (m: Mode) => {
    setMode(m);
    setHargaAkhirStr("");
    setPersenStr("");
  };

  const isiHargaAkhir = (val: string) => {
    setHargaAkhirStr(val);
    const akhir = val === "" ? null : parseInt(val, 10) || 0;
    onChangeDiscount(akhir === null ? 0 : Math.max(0, hargaNormal - akhir));
  };

  const isiPersen = (val: string) => {
    const bersih = val.replace(/[^0-9.,]/g, "").replace(",", ".");
    setPersenStr(bersih);
    const p = bersih === "" ? null : parseFloat(bersih);
    if (p === null || isNaN(p)) onChangeDiscount(0);
    else onChangeDiscount(Math.max(0, Math.round((hargaNormal * Math.min(p, 100)) / 100)));
  };

  const inputCls =
    "w-full px-4 py-3 min-h-[44px] border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all bg-white hover:border-gold-300";

  if (items.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-gold-300 bg-gold-50/60 p-4 text-sm text-slate-500">
        <p className="font-semibold text-gold-700 mb-1">Kalkulator Diskon</p>
        Pilih paket di Daftar Item dulu, nanti hitungannya muncul di sini.
      </div>
    );
  }

  /* Pilih kotak status mana yang tampil */
  let kunciStatus: keyof typeof LABEL_STATUS = "belum";
  let skor: number | null = null;
  let catatan: string | null = null;

  if (discount <= 0) {
    kunciStatus = "belum";
    catatan = "Harga normal, belum ada potongan.";
  } else if (galat) {
    kunciStatus = "gagal";
    catatan =
      galat === "PIN belum diisi"
        ? "Masukkan PIN di bagian atas halaman dulu."
        : "Coba lagi sebentar. Diskonnya tetap tersimpan.";
  } else if (hasil) {
    kunciStatus = hasil.status;
    skor = hasil.skor;
    if (hasil.status === "tidak-lengkap") catatan = hasil.pesan || null;
  }

  const st = LABEL_STATUS[kunciStatus];

  return (
    <div className="rounded-xl border-2 border-gold-300 bg-gold-50/60 p-4 space-y-4">
      <div>
        <p className="font-semibold text-gold-700">Kalkulator Diskon</p>
        <p className="text-xs text-slate-500">
          Dari {jumlahPaket > 0 ? `${jumlahPaket} paket` : "add-on"} yang dipilih di Daftar Item
          {hasil?.bundling ? " (hitungan bundling)" : ""}
        </p>
      </div>

      <div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          {([
            ["rp", "Harga Akhir (Rp)"],
            ["persen", "Diskon (%)"],
          ] as [Mode, string][]).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => gantiMode(m)}
              className={`min-h-[44px] py-2.5 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                mode === m
                  ? "border-gold-500 bg-white text-gold-700"
                  : "border-gold-200 bg-white/60 text-slate-500 hover:border-gold-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === "rp" ? (
          <NumInput
            value={formatRupiahInput(hargaAkhirStr)}
            onChange={(v) => isiHargaAkhir(v.replace(/\D/g, ""))}
            min={0}
            placeholder={`Harga coret, contoh ${formatRupiah(hargaNormal)}`}
            className={inputCls}
          />
        ) : (
          <input
            type="text"
            inputMode="decimal"
            value={persenStr}
            onChange={(e) => isiPersen(e.target.value)}
            placeholder="Contoh 10"
            className={inputCls}
          />
        )}
        <p className="text-xs text-slate-400 mt-1">Hasilnya langsung mengisi kolom Diskon di atas.</p>
      </div>

      <div className="rounded-xl bg-white border border-gold-200 p-4 space-y-2">
        <div className="flex justify-between gap-3 text-sm">
          <span className="text-slate-500">Total Awal</span>
          <span className="font-medium text-slate-800 tabular-nums">{formatRupiah(hargaNormal)}</span>
        </div>
        <div className="flex justify-between gap-3 text-sm">
          <span className="text-slate-500">Potongan</span>
          <span className="font-medium text-red-500 tabular-nums">- {formatRupiah(discount)}</span>
        </div>
        <div className="border-t border-gold-200 pt-2 flex justify-between gap-3 text-sm">
          <span className="font-bold text-slate-800">Total Akhir</span>
          <span className="font-bold text-gold-700 tabular-nums">{formatRupiah(hargaAkhir)}</span>
        </div>
      </div>

      <div className={`rounded-xl border px-3 py-2.5 ${st.kelas}`}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{memuat ? "Menghitung…" : st.judul}</span>
          {skor !== null && !memuat && (
            <span className="text-sm font-bold tabular-nums">
              {formatSkor(skor)} / {SKOR_MAKS}
            </span>
          )}
        </div>
        {skor !== null && !memuat && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${st.bar}`}
              style={{ width: `${(skor / SKOR_MAKS) * 100}%` }}
            />
          </div>
        )}
        {catatan && !memuat && <p className="mt-1.5 text-xs opacity-90">{catatan}</p>}
      </div>
    </div>
  );
}
