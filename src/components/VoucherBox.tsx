import { useState } from "react";
import { formatRupiah } from "../types/invoice";
import type { Voucher } from "../utils/hargaApi";

/* ===== Voucher bundling =====
 * Voucher hanya ditawarkan kalau paketnya memenuhi syarat. Kode juga bisa
 * diketik manual; kalau belum cocok, alasannya ditampilkan.
 */
export default function VoucherBox({
  cocok,
  aktif,
  potongan,
  pesan,
  onPakai,
  onKetik,
  onLepas,
}: {
  cocok: Voucher | null;
  aktif: Voucher | null;
  potongan: number;
  pesan: string;
  onPakai: () => void;
  onKetik: (kode: string) => void;
  onLepas: () => void;
}) {
  const [kode, setKode] = useState("");

  if (aktif) {
    return (
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-emerald-800 break-words">Voucher {aktif.kode} terpasang</p>
            <p className="mt-0.5 text-emerald-700">
              Potongan {formatRupiah(potongan)}, paket jadi {formatRupiah(aktif.hargaAkhir)}
            </p>
          </div>
          <button
            type="button"
            onClick={onLepas}
            className="shrink-0 min-h-[44px] px-3 -my-2 font-semibold text-emerald-800 underline"
          >
            Lepas
          </button>
        </div>
        {aktif.free.length > 0 && (
          <ul className="mt-3 border-t border-emerald-200 pt-3 space-y-1.5 text-slate-700">
            {aktif.free.map((f) => (
              <li key={f.nama} className="flex justify-between gap-3">
                <span>
                  {f.nama} x{f.qty}
                </span>
                <span className="shrink-0 tabular-nums">{formatRupiah(f.harga * f.qty)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-emerald-700">Item di atas masuk otomatis ke invoice.</p>
      </div>
    );
  }

  const pasang = () => {
    const k = kode.replace(/\s+/g, "").toUpperCase();
    if (k) onKetik(k);
  };

  return (
    <div className="mt-4 rounded-xl border border-gold-200 bg-gold-50/60 p-4 text-sm">
      <p className="font-semibold text-gold-700 mb-2">Voucher</p>
      {cocok && (
        <button
          type="button"
          onClick={onPakai}
          className="mb-3 w-full min-h-[44px] rounded-xl border border-gold-500 bg-white px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-gold-50"
        >
          <span className="min-w-0">
            <span className="block font-bold text-slate-800 break-words">{cocok.kode}</span>
            <span className="block text-xs text-slate-500">
              {cocok.paket}, jadi {formatRupiah(cocok.hargaAkhir)}
            </span>
          </span>
          <span className="shrink-0 font-semibold text-gold-700">Pakai</span>
        </button>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          aria-label="Kode voucher"
          value={kode}
          onChange={(e) => setKode(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              pasang();
            }
          }}
          autoComplete="off"
          placeholder="Ketik kode voucher"
          className="flex-1 min-w-0 px-4 py-3 min-h-[44px] border border-gold-200 rounded-xl text-[16px] sm:text-sm outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-500 bg-white placeholder:normal-case"
        />
        <button
          type="button"
          onClick={pasang}
          className="min-h-[44px] px-5 rounded-xl border border-gold-300 bg-white text-gold-700 font-semibold hover:bg-gold-50"
        >
          Pasang
        </button>
      </div>
      {pesan && (
        <p role="status" className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {pesan}
        </p>
      )}
    </div>
  );
}
