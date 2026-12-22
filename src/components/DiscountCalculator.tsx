import { useEffect, useState } from "react";
import {
  InvoiceItem,
  PriceItem,
  ModalSource,
  formatRupiah,
  formatRupiahInput,
  getModalByName,
} from "../types/invoice";
import {
  ringkasItem,
  hitungPromo,
  LABEL_STATUS,
  formatPersen,
  TARGET_BUNDLE,
  TARGET_ALA_CARTE,
  TOLERANSI_DI_ATAS_TARGET,
} from "../utils/promoCalc";
import { isAddOn } from "../utils/logFinance";
import NumInput from "./NumInput";

const DETAIL_KEY = "invoice_promo_detail";

type Mode = "rp" | "persen";

/* ===== Kalkulator Diskon =====
 * Mengikuti tab "Promo Calc" di sheet Proyeksi Harga, tapi paketnya
 * langsung diambil dari Daftar Item yang sudah dipilih di form.
 * Hasil potongannya mengisi kolom Diskon, jadi tidak ada hitungan dobel.
 */
export default function DiscountCalculator({
  items,
  priceList,
  modalSource,
  discount,
  onChangeDiscount,
}: {
  items: InvoiceItem[];
  priceList: PriceItem[];
  modalSource: ModalSource;
  discount: number;
  onChangeDiscount: (rp: number) => void;
}) {
  const [mode, setMode] = useState<Mode>("rp");
  const [hargaAkhirStr, setHargaAkhirStr] = useState("");
  const [persenStr, setPersenStr] = useState("");
  const [showDetail, setShowDetail] = useState(() => {
    try {
      return localStorage.getItem(DETAIL_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DETAIL_KEY, showDetail ? "1" : "0");
    } catch {
      // abaikan
    }
  }, [showDetail]);

  const itemsPromo = items.map((it) => ({
    name: it.name,
    qty: it.qty,
    price: it.price,
    modal: getModalByName(it.name, priceList),
  }));
  const { hargaNormal, totalHpp, tanpaHpp } = ringkasItem(itemsPromo);
  const jumlahPaket = items
    .filter((it) => !isAddOn(it.name))
    .reduce((n, it) => n + Math.max(1, it.qty), 0);

  const hppLengkap = tanpaHpp.length === 0 && hargaNormal > 0;
  const hasil = hitungPromo(hargaNormal, totalHpp, discount, jumlahPaket);
  const st = LABEL_STATUS[hasil.status];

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

  const baris = (label: string, nilai: string, tebal = false, warna = "text-slate-800") => (
    <div className="flex justify-between gap-3 text-sm">
      <span className={tebal ? "font-bold text-slate-800" : "text-slate-500"}>{label}</span>
      <span className={`${tebal ? "font-bold" : "font-medium"} ${warna}`}>{nilai}</span>
    </div>
  );

  if (items.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-gold-300 bg-gold-50/60 p-4 text-sm text-slate-500">
        <p className="font-semibold text-gold-700 mb-1">Kalkulator Diskon</p>
        Pilih paket di Daftar Item dulu, nanti hitungannya muncul di sini.
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-gold-300 bg-gold-50/60 p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gold-700">Kalkulator Diskon</p>
          <p className="text-xs text-slate-500">
            Dari {jumlahPaket > 0 ? `${jumlahPaket} paket` : "add-on"} yang dipilih di Daftar Item
          </p>
        </div>
        {hppLengkap && (
          <span className={`shrink-0 text-xs font-bold px-3 py-1 rounded-full border ${st.kelas}`}>{st.judul}</span>
        )}
      </div>

      {/* Pilih cara isi: salah satu saja, seperti "Isi salah 1 Disini" di sheet */}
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
        {baris("Harga Jual Normal", formatRupiah(hasil.hargaNormal))}
        {baris("Potongan", `- ${formatRupiah(hasil.potongan)} (${formatPersen(hasil.persenDiskon, 1)})`, false, "text-red-500")}
        <div className="border-t border-gold-200 pt-2">
          {baris("Harga Jual Diskon", formatRupiah(hasil.hargaDiskon), true, "text-gold-700")}
        </div>
      </div>

      {tanpaHpp.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          ⚠️ HPP belum ada untuk: {tanpaHpp.join(", ")}. Status dan margin belum bisa dihitung. Tambahkan kolom HPP di
          sheet harga untuk item ini.
        </p>
      )}

      {hppLengkap && (
        <>
          <div className={`rounded-xl border px-3 py-2.5 text-sm ${st.kelas}`}>
            <p className="font-bold">{st.judul}</p>
            <p className="text-xs mt-0.5 opacity-90">
              {hasil.status === "approved" &&
                `Margin setelah diskon ${formatPersen(hasil.marginSesudah)}, masih di rentang target ${formatPersen(
                  hasil.target,
                  0
                )}–${formatPersen(hasil.target + TOLERANSI_DI_ATAS_TARGET, 0)}.`}
              {hasil.status === "diskusikan" &&
                `Margin setelah diskon ${formatPersen(hasil.marginSesudah)}, di bawah target ${formatPersen(
                  hasil.target,
                  0
                )}. Konfirmasi dulu sebelum dikasih ke klien.`}
              {hasil.status === "terlalu-tinggi" &&
                `Margin setelah diskon ${formatPersen(hasil.marginSesudah)}, masih jauh di atas target ${formatPersen(
                  hasil.target,
                  0
                )}. Diskonnya bisa dibahas lagi.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowDetail(!showDetail)}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border-2 border-gold-200 bg-white px-4 py-2.5 text-sm font-semibold text-gold-700 hover:border-gold-300"
          >
            Detail HPP &amp; margin
            <svg
              className={`w-5 h-5 shrink-0 transition-transform ${showDetail ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showDetail && (
            <div className="rounded-xl bg-white border border-gold-200 p-4 space-y-2">
              {baris("Total HPP", formatRupiah(hasil.totalHpp))}
              <div className="border-t border-gold-200 pt-2 grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1 text-sm">
                <span className="text-slate-500" />
                <span className="text-xs font-semibold text-slate-500 text-right">Sebelum</span>
                <span className="text-xs font-semibold text-slate-500 text-right">Sesudah</span>

                <span className="text-slate-500">Profit Margin</span>
                <span className="text-right font-medium text-slate-800">{formatPersen(hasil.marginSebelum)}</span>
                <span className="text-right font-bold text-gold-700">{formatPersen(hasil.marginSesudah)}</span>

                <span className="text-slate-500">Net Profit</span>
                <span className="text-right font-medium text-slate-800">{formatRupiah(hasil.profitSebelum)}</span>
                <span className="text-right font-bold text-gold-700">{formatRupiah(hasil.profitSesudah)}</span>
              </div>
              <div className="border-t border-gold-200 pt-2">
                {baris(
                  "Deviasi margin",
                  hasil.deviasiMargin === null ? "—" : formatPersen(hasil.deviasiMargin),
                  false,
                  "text-red-500"
                )}
                {baris(
                  "Target margin",
                  `${formatPersen(hasil.target, 0)} (${jumlahPaket >= 2 ? "bundling" : "satuan"})`
                )}
              </div>
              <p className="text-xs text-slate-400 pt-1">
                Target: bundling {formatPersen(TARGET_BUNDLE, 0)}, satuan {formatPersen(TARGET_ALA_CARTE, 0)}. HPP{" "}
                {modalSource === "sheet"
                  ? "diambil dari sheet harga."
                  : "memakai angka bawaan aplikasi (22 Des 2026), bukan dari sheet."}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
