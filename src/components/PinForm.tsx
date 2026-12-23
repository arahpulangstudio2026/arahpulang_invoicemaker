import { useState } from "react";
import { cekPin, simpanPin, EVENT_PIN_DISIMPAN } from "../utils/hargaApi";

type Status = "diam" | "cek" | "salah" | "gagal";

/**
 * Isian PIN admin. PIN dicek ke sheet dulu sebelum disimpan, jadi salah ketik
 * tidak pernah tersimpan diam-diam.
 */
export default function PinForm({ pesan }: { pesan?: string }) {
  const [pin, setPin] = useState("");
  const [lihat, setLihat] = useState(false);
  const [status, setStatus] = useState<Status>("diam");

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = pin.trim();
    if (!v || status === "cek") return;
    setStatus("cek");
    try {
      const benar = await cekPin(v);
      if (!benar) {
        setStatus("salah");
        return;
      }
      simpanPin(v);
      setPin("");
      setStatus("diam");
      window.dispatchEvent(new Event(EVENT_PIN_DISIMPAN));
    } catch {
      setStatus("gagal");
    }
  };

  return (
    <form onSubmit={simpan} className="space-y-2">
      {pesan && <p className="text-xs text-amber-900">{pesan}</p>}
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            type={lihat ? "text" : "password"}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (status !== "cek") setStatus("diam");
            }}
            placeholder="PIN admin"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-label="PIN admin"
            className="w-full pl-4 pr-16 py-3 min-h-[44px] border border-amber-300 rounded-xl text-[16px] sm:text-sm outline-none focus:border-amber-500 bg-white"
          />
          <button
            type="button"
            onClick={() => setLihat((x) => !x)}
            aria-label={lihat ? "Sembunyikan PIN" : "Tampilkan PIN"}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] px-3 text-xs font-semibold text-amber-800"
          >
            {lihat ? "Sembunyi" : "Lihat"}
          </button>
        </div>
        <button
          type="submit"
          disabled={status === "cek"}
          className="min-h-[44px] px-5 rounded-xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 disabled:opacity-60"
        >
          {status === "cek" ? "Cek…" : "Simpan"}
        </button>
      </div>
      {status === "salah" && (
        <p className="text-xs font-semibold text-red-700">PIN salah. Perhatikan huruf besar-kecilnya, lalu coba lagi.</p>
      )}
      {status === "gagal" && (
        <p className="text-xs font-semibold text-red-700">Tidak tersambung ke sheet. Cek internet, lalu coba lagi.</p>
      )}
    </form>
  );
}
