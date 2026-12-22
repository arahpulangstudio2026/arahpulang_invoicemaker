import { useState } from "react";
import {
  InvoiceItem,
  PriceItem,
  ModalSource,
  formatRupiah,
  formatRupiahInput,
  getModalByName,
} from "../types/invoice";
import { ringkasItem, hitungPromo, LABEL_STATUS, formatPersen } from "../utils/promoCalc";
import { isAddOn } from "../utils/logFinance";
import NumInput from "./NumInput";

type Mode = "rp" | "persen";

/** Penjelasan status untuk admin. Sengaja tanpa angka margin. */
const PESAN_STATUS: Record<string, string> = {
  approved: "Diskon ini aman, boleh langsung dipakai.",
  diskusikan: "Diskon terlalu besar. Konfirmasi dulu sebelum dikasih ke klien.",
  "terlalu-tinggi": "Masih ada ruang diskon. Bisa dibahas lagi kalau klien nawar.",
};

/* ===== Kalkulator Diskon =====
 * Mengikuti tab "Calculator" di sheet Panduan Admin: admin cuma lihat
 * Total Awal, Potongan, Total Akhir, dan Status. Angka modal dan margin
 * dipakai untuk menghitung status, tapi tidak ditampilkan.
 * Paketnya diambil dari Daftar Item, hasil potongannya mengisi kolom Diskon.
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

  const statusSiap = tanpaHpp.length === 0 && hargaNormal > 0;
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
        {statusSiap && (
          <span className={`shrink-0 text-xs font-bold px-3 py-1 rounded-full border ${st.kelas}`}>{st.judul}</span>
        )}
      </div>

      {/* Isi salah satu saja, seperti "Isi salah 1 Disini" di sheet */}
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
          <span className="font-medium text-slate-800">{formatRupiah(hasil.hargaNormal)}</span>
        </div>
        <div className="flex justify-between gap-3 text-sm">
          <span className="text-slate-500">Potongan</span>
          <span className="font-medium text-red-500">
            - {formatRupiah(hasil.potongan)} ({formatPersen(hasil.persenDiskon, 1)})
          </span>
        </div>
        <div className="border-t border-gold-200 pt-2 flex justify-between gap-3 text-sm">
          <span className="font-bold text-slate-800">Total Akhir</span>
          <span className="font-bold text-gold-700">{formatRupiah(hasil.hargaDiskon)}</span>
        </div>
      </div>

      {tanpaHpp.length > 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          ⚠️ Status belum bisa dihitung karena data acuan untuk {tanpaHpp.join(", ")} belum ada. Lapor ke Finance dulu
          sebelum kasih diskon paket ini.
        </p>
      ) : (
        <div className={`rounded-xl border px-3 py-2.5 text-sm ${st.kelas}`}>
          <p className="font-bold">{st.judul}</p>
          <p className="text-xs mt-0.5 opacity-90">{PESAN_STATUS[hasil.status]}</p>
        </div>
      )}

      {modalSource === "default" && statusSiap && (
        <p className="text-xs text-slate-400">Status memakai data acuan 22 Desember 2026.</p>
      )}
    </div>
  );
}
