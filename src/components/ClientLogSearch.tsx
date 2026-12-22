import { useEffect, useMemo, useRef, useState } from "react";
import { PriceItem, formatRupiah, formatTanggal } from "../types/invoice";
import { LOG_FINANCE_URL } from "../utils/logFinance";

/* ===== Cari client dari sheet "Log Invoice" (Keuangan_2026) =====
 * Dipakai saat membuat Receipt DP, Invoice FP, atau Receipt FP:
 * admin cukup ketik nama client, pilih transaksinya, form terisi otomatis.
 */

// Harus SAMA dengan TOKEN di Code.gs (dan di utils/logFinance.ts)
const LOG_TOKEN = "ARAHPULANG-LOG-2026";
const MIN_HURUF = 2;
const TIMEOUT_MS = 15000;

export interface LogRow {
  timestamp: string;
  noDokumen: string;
  jenisDokumen: string; // INVOICE-DP | RECEIPT-DP | INVOICE-FP | RECEIPT-FP
  tanggalDokumen: string;
  namaKlien: string;
  paket: string;
  addOn: string;
  tanggalBooking: string;
  hargaAwal: number;
  diskon: number;
  hargaAkhir: number;
  nominalDokumen: number;
  sisaTagihan: number;
  catatan: string;
  dibuatOleh: string;
}

/** Satu transaksi = satu client + satu tanggal booking */
export interface LogGroup {
  key: string;
  namaKlien: string;
  tanggalBooking: string;
  docs: LogRow[]; // urut dari yang paling lama
  latest: LogRow;
  dpTerbayar: number; // jumlah semua RECEIPT-DP
  invoiceDP: number; // nominal INVOICE-DP terakhir
  status: "lunas" | "dp-masuk" | "tunggu-dp" | "tunggu-pelunasan";
}

export interface LogFill {
  clientName: string;
  bookingDate: string;
  paymentType: "DP" | "Full Payment";
  items: { name: string; qty: number }[];
  discount: number;
  amountPaid: number | null; // untuk Receipt DP
  previousDP: number | null; // untuk FP
  group: LogGroup;
  missingItems: string[]; // nama item di log yang tidak ada di daftar harga sekarang
}

export async function cariLog(q: string, signal: AbortSignal): Promise<LogRow[]> {
  const url = `${LOG_FINANCE_URL}?action=cari&token=${encodeURIComponent(LOG_TOKEN)}&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal });
  const data = await res.json();
  if (!data?.ok) throw new Error(data?.error || "Gagal membaca Log Invoice");
  return (data.rows || []) as LogRow[];
}

function normNama(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function groupRows(rows: LogRow[]): LogGroup[] {
  const map = new Map<string, LogRow[]>();
  rows.forEach((r) => {
    const key = `${normNama(r.namaKlien)}|${r.tanggalBooking}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  });
  const groups: LogGroup[] = [];
  map.forEach((docs, key) => {
    docs.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const latest = docs[docs.length - 1];
    const jenis = (j: string) => docs.filter((d) => d.jenisDokumen === j);
    const dpTerbayar = jenis("RECEIPT-DP").reduce((s, d) => s + d.nominalDokumen, 0);
    const invDP = jenis("INVOICE-DP");
    const status: LogGroup["status"] = jenis("RECEIPT-FP").length
      ? "lunas"
      : dpTerbayar > 0
      ? "dp-masuk"
      : invDP.length
      ? "tunggu-dp"
      : "tunggu-pelunasan";
    groups.push({
      key,
      namaKlien: latest.namaKlien,
      tanggalBooking: latest.tanggalBooking,
      docs,
      latest,
      dpTerbayar,
      invoiceDP: invDP.length ? invDP[invDP.length - 1].nominalDokumen : 0,
      status,
    });
  });
  // Transaksi terbaru di atas
  return groups.sort((a, b) => b.latest.timestamp.localeCompare(a.latest.timestamp));
}

/** "Couple Mecca, Couple Mecca, Add Video" -> [{Couple Mecca, 2}, {Add Video, 1}] */
function parseItems(text: string, priceList: PriceItem[], missing: string[]) {
  const out: { name: string; qty: number }[] = [];
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((raw) => {
      const found = priceList.find((p) => p.name.toLowerCase() === raw.toLowerCase());
      const name = found ? found.name : raw;
      if (!found && !missing.includes(raw)) missing.push(raw);
      const ada = out.find((o) => o.name === name);
      if (ada) ada.qty += 1;
      else out.push({ name, qty: 1 });
    });
  return out;
}

export function buildFill(g: LogGroup, priceList: PriceItem[]): LogFill {
  const missing: string[] = [];
  const items = [
    ...parseItems(g.latest.paket, priceList, missing),
    ...parseItems(g.latest.addOn, priceList, missing),
  ];
  let paymentType: LogFill["paymentType"] = "Full Payment";
  let amountPaid: number | null = null;
  let previousDP: number | null = null;
  if (g.status === "tunggu-dp") {
    paymentType = "DP";
    amountPaid = g.invoiceDP || null;
  } else if (g.status === "dp-masuk" || g.status === "lunas") {
    previousDP = g.dpTerbayar;
  } else {
    // Hanya ada INVOICE-FP: DP terbayar = total - tagihan pelunasan
    const invFP = [...g.docs].reverse().find((d) => d.jenisDokumen === "INVOICE-FP");
    previousDP = invFP ? Math.max(0, invFP.hargaAkhir - invFP.nominalDokumen) : 0;
  }
  return {
    clientName: g.namaKlien.toUpperCase(),
    bookingDate: g.tanggalBooking,
    paymentType,
    items: items.length ? items : [{ name: "", qty: 1 }],
    discount: g.latest.diskon,
    amountPaid,
    previousDP,
    group: g,
    missingItems: missing,
  };
}

const STATUS_LABEL: Record<LogGroup["status"], { text: string; cls: string; saran: string }> = {
  "tunggu-dp": { text: "Belum DP", cls: "bg-amber-100 text-amber-700", saran: "Siap bikin Receipt DP" },
  "dp-masuk": { text: "DP masuk", cls: "bg-blue-100 text-blue-700", saran: "Siap bikin Invoice / Receipt FP" },
  "tunggu-pelunasan": { text: "Tagihan FP", cls: "bg-purple-100 text-purple-700", saran: "Siap bikin Receipt FP" },
  lunas: { text: "Lunas", cls: "bg-green-100 text-green-700", saran: "Sudah ada Receipt FP" },
};

function tgl(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? formatTanggal(s) : s || "—";
}

export default function ClientLogSearch({
  priceList,
  onPick,
}: {
  priceList: PriceItem[];
  onPick: (fill: LogFill) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Cari otomatis 0,6 detik setelah berhenti mengetik
  useEffect(() => {
    const query = q.trim();
    abortRef.current?.abort();
    if (query.length < MIN_HURUF) {
      setRows(null);
      setError("");
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      let timedOut = false;
      const kill = setTimeout(() => {
        timedOut = true;
        ctrl.abort();
      }, TIMEOUT_MS);
      try {
        setRows(await cariLog(query, ctrl.signal));
      } catch (err) {
        // Dibatalkan karena admin lanjut mengetik: abaikan
        if (!ctrl.signal.aborted || timedOut) {
          console.error("Cari Log Invoice gagal:", err);
          setError("Gagal membaca Log Invoice. Cek internet, atau coba lagi sebentar.");
          setRows(null);
        }
      } finally {
        clearTimeout(kill);
        if (abortRef.current === ctrl) setLoading(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [q]);

  const groups = useMemo(() => (rows ? groupRows(rows) : []), [rows]);

  const pick = (g: LogGroup) => {
    onPick(buildFill(g, priceList));
    close();
  };

  const close = () => {
    abortRef.current?.abort();
    setQ("");
    setRows(null);
    setError("");
    setLoading(false);
    setOpen(false);
  };

  // Tertutup: cukup tombol untuk membuka
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-5 w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-gold-300 bg-gold-50/60 hover:bg-gold-50 active:bg-gold-100 px-4 py-3 text-left transition-colors"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-gold-700">
          <svg className="w-5 h-5 text-gold-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
          </svg>
          <span className="flex flex-col leading-tight">
            <span>Cari dari Log Invoice</span>
            <span className="font-normal text-xs text-slate-500 mt-0.5">Untuk Receipt / Pelunasan</span>
          </span>
        </span>
        <svg className="w-5 h-5 text-gold-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    );
  }

  return (
    <div className="mb-5 rounded-xl border-2 border-dashed border-gold-300 bg-gold-50/60 p-4">
      <div className="flex items-start justify-between gap-2 mb-1">
        <label className="block text-sm font-semibold text-gold-700">
          Cari dari Log Invoice <span className="font-normal text-slate-500">(untuk Receipt / Pelunasan)</span>
        </label>
        <button
          type="button"
          onClick={close}
          aria-label="Tutup pencarian"
          className="shrink-0 -mt-2 -mr-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-gold-500 hover:text-gold-700 rounded-lg"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>
      <p className="text-xs text-slate-500 mb-2">
        Ketik nama client. Data paket, diskon, dan DP terisi otomatis dari dokumen sebelumnya.
      </p>
      <div className="relative">
        <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gold-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Contoh: dessy"
          autoComplete="off"
          autoFocus
          className="w-full pl-10 pr-10 min-h-[44px] py-3 border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm bg-white focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none"
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-gold-300 border-t-gold-600 rounded-full animate-spin" />
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {rows && !loading && groups.length === 0 && (
        <p className="mt-2 text-sm text-slate-500">
          Client "{q.trim()}" belum ada di Log Invoice. Isi form manual seperti biasa.
        </p>
      )}

      {groups.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-slate-500">
            {groups.length} transaksi ditemukan. Cocokkan tanggal booking, paket, dan dokumen terakhir sebelum memilih.
          </p>
          {groups.map((g) => {
            const st = STATUS_LABEL[g.status];
            const L = g.latest;
            const item = [L.paket, L.addOn].filter(Boolean).join(", ");
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => pick(g)}
                className="w-full text-left bg-white border-2 border-gold-200 hover:border-gold-500 active:bg-gold-50 rounded-xl p-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-slate-800 uppercase">{g.namaKlien}</span>
                  <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{st.text}</span>
                </div>
                <dl className="mt-2 grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 text-sm">
                  <dt className="text-slate-500">Tgl Booking</dt>
                  <dd className="font-semibold text-slate-800">{tgl(g.tanggalBooking)}</dd>
                  <dt className="text-slate-500">Paket</dt>
                  <dd className="text-slate-800">{item || "—"}</dd>
                  <dt className="text-slate-500">Dok. terakhir</dt>
                  <dd className="text-slate-800">
                    {L.jenisDokumen} · {L.noDokumen || "tanpa nomor"} · {tgl(L.tanggalDokumen)}
                  </dd>
                  <dt className="text-slate-500">Total</dt>
                  <dd className="text-slate-800">
                    {formatRupiah(L.hargaAkhir)}
                    {g.dpTerbayar > 0 && <span className="text-slate-500"> · DP masuk {formatRupiah(g.dpTerbayar)}</span>}
                  </dd>
                </dl>
                <p className="mt-2 text-xs font-semibold text-gold-600">{st.saran} →</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
