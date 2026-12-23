import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  PriceItem,
  InvoiceItem,
  InvoiceData,
  PaymentType,
  formatRupiah,
  formatRupiahInput,
  generateInvoiceNumber,
  generateReceiptNumber,
  getPriceByName,
  loadInitialPriceList,
  fetchPriceList,
  PriceListResult,
  generateFileName,
  getTodayDate,
  formatTanggal,
  rincianDiskon,
} from "../types/invoice";
import { sendLogFinance, isAddOn, joinItems, JenisDokumen, LogFinancePayload } from "../utils/logFinance";
import { isNamaLengkap, cariDobel, peringatanNominalDP, pilihanBulan } from "../utils/cekDokumen";
import { ambilPin, simpanPin, ambilVoucher, Voucher } from "../utils/hargaApi";
import { cariVoucherCocok, alasanTidakCocok, terapkanVoucher, catatanVoucher, kodeDariCatatan } from "../utils/voucher";

const ADMIN_NAME_KEY = "invoice_admin_name";
/** Batas waktu cek kuitansi dobel sebelum kirim (10 detik) */
const CEK_DOBEL_TIMEOUT_MS = 10000;
import logoImg from "../assets/logo-arahpulang.png";
import PackageSearch from "./PackageSearch";
import ClientLogSearch, { LogFill, LogRow, cariLog } from "./ClientLogSearch";
import DiscountCalculator from "./DiscountCalculator";
import NumInput from "./NumInput";
import VoucherBox from "./VoucherBox";

interface FormItem {
  name: string;
  qty: number;
}

/* ===== Chevron Icon for selects ===== */
function ChevronDown({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

/* ===== Custom Select Wrapper ===== */
function SelectField({
  value,
  onChange,
  children,
  className = "",
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        className={`appearance-none w-full pl-4 pr-10 min-h-[44px] py-3 border border-gold-200 rounded-xl text-[16px] sm:text-sm font-medium
          focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all
          bg-white hover:border-gold-300 active:border-gold-400 cursor-pointer ${className}`}
      >
        {children}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
        <ChevronDown className="w-5 h-5 text-gold-700" />
      </div>
    </div>
  );
}

/* ===== Qty Stepper ===== */
function QtyStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex items-center border border-gold-200 rounded-xl overflow-hidden bg-white hover:border-gold-300 transition-all min-h-[44px]">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        className="min-w-[44px] min-h-[44px] px-3 py-2.5 text-gold-600 hover:bg-gold-50 active:bg-gold-100 transition-colors font-bold text-lg leading-none"
      >
        −
      </button>
      <input
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(Math.max(1, Number(e.target.value) || 1))}
        className="w-14 text-center min-h-[44px] py-2.5 text-[16px] sm:text-sm font-semibold text-slate-800 border-x-2 border-gold-200 outline-none bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="min-w-[44px] min-h-[44px] px-3 py-2.5 text-gold-600 hover:bg-gold-50 active:bg-gold-100 transition-colors font-bold text-lg leading-none"
      >
        +
      </button>
    </div>
  );
}

/* ===== Daftar Harga (diambil dari Google Sheet, hanya tampilan) ===== */
function PriceListViewer({
  priceList,
  source,
  fetchedAt,
  loading,
  onRefresh,
}: {
  priceList: PriceItem[];
  source: PriceListResult["source"];
  fetchedAt?: number;
  loading: boolean;
  onRefresh: () => void;
}) {
  const waktu = fetchedAt
    ? new Date(fetchedAt).toLocaleString("id-ID", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="space-y-4">
      <div
        className={`text-xs rounded-lg px-3 py-2 border ${
          source === "sheet"
            ? "bg-green-50 border-green-200 text-green-700"
            : "bg-amber-50 border-amber-200 text-amber-700"
        }`}
      >
        {loading
          ? "Mengambil harga terbaru dari Google Sheet..."
          : source === "sheet"
          ? `Harga terbaru dari Google Sheet${waktu ? ` (diambil ${waktu})` : ""}.`
          : source === "cache"
          ? `Tidak bisa terhubung ke Google Sheet. Memakai harga terakhir${waktu ? ` (${waktu})` : ""}.`
          : "Tidak bisa terhubung ke Google Sheet. Memakai harga bawaan aplikasi."}
      </div>
      <div className="space-y-2">
        {priceList.map((p, i) => (
          <div key={i} className="flex justify-between items-center bg-gold-50 px-4 py-2.5 rounded-lg text-sm border border-gold-100">
            <span className="text-slate-700 font-medium">{p.name}</span>
            <span className="text-gold-700 font-semibold">{formatRupiah(p.price)}</span>
          </div>
        ))}
      </div>
      <button
        onClick={onRefresh}
        disabled={loading}
        className="w-full min-h-[44px] py-2.5 bg-gold-600 hover:bg-gold-700 active:bg-gold-800 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-60"
      >
        {loading ? "Memuat..." : "Muat Ulang Harga"}
      </button>
      <p className="text-xs text-slate-500">
        Untuk mengubah harga, edit Google Sheet "Harga Arah Pulang". Perubahan muncul di aplikasi dalam beberapa menit.
      </p>
    </div>
  );
}

/* ===== Main Invoice Form ===== */
export default function InvoiceForm() {
  const [priceResult, setPriceResult] = useState<PriceListResult>(() => loadInitialPriceList());
  const [priceLoading, setPriceLoading] = useState(true);
  const priceList = priceResult.list;
  const [showPriceManager, setShowPriceManager] = useState(false);
  const [clientName, setClientName] = useState("");
  const [date, setDate] = useState(() => getTodayDate());
  const [paymentType, setPaymentType] = useState<PaymentType>("DP");
  const [previousDPStr, setPreviousDPStr] = useState("");
  const [pinTersimpan, setPinTersimpan] = useState(() => ambilPin());
  const [pinStr, setPinStr] = useState("");
  const [dpDueStr, setDpDueStr] = useState("");
  const [items, setItems] = useState<FormItem[]>([{ name: "", qty: 1 }]);
  const [discountStr, setDiscountStr] = useState("");
  // Voucher bundling dari Proyeksi Harga. Kosong kalau belum bisa dimuat.
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [voucherKode, setVoucherKode] = useState("");
  const [voucherPesan, setVoucherPesan] = useState("");
  // Transaksi dari log yang dulu memakai voucher: harga lamanya dipertahankan
  const [voucherLog, setVoucherLog] = useState<{ kode: string; diskon: number; hargaAwal: number } | null>(null);
  const [amountPaidStr, setAmountPaidStr] = useState("");
  const [note, setNote] = useState("");
  // Data yang terakhir diisi dari Log Invoice (untuk banner pengecekan)
  const [logFill, setLogFill] = useState<LogFill | null>(null);
  // Tanggal Booking = tanggal shoot. Sengaja kosong supaya tidak terisi tanggal hari ini tanpa sadar.
  const [bookingDate, setBookingDate] = useState("");
  // Klien baru tahu bulannya: tanggal dicatat sebagai tanggal 01
  const [bookingBulanSaja, setBookingBulanSaja] = useState(false);
  // Klien memang cuma punya 1 nama (dikonfirmasi admin)
  const [satuNama, setSatuNama] = useState(false);
  const [adminName, setAdminName] = useState(() => {
    try {
      return localStorage.getItem(ADMIN_NAME_KEY) || "";
    } catch {
      return "";
    }
  });
  // Pop-up "Kirim ke Log Finance?" → dokumen mana yang akan di-download
  const [confirmDoc, setConfirmDoc] = useState<"invoice" | "receipt" | null>(null);
  const [sendingLog, setSendingLog] = useState(false);
  // Hasil cek dokumen yang sama di Log Invoice
  const [cekDobel, setCekDobel] = useState<{ status: "cek" | "aman" | "dobel" | "gagal"; row?: LogRow }>({ status: "aman" });
  const cekAbort = useRef<AbortController | null>(null);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  
  // Track what was generated: 'invoice', 'receipt', or 'both'
  const [generatedType, setGeneratedType] = useState<"invoice" | "receipt" | "both" | null>(null);

  const diskonManual = discountStr === "" ? 0 : parseInt(discountStr, 10) || 0;
  const amountPaidRaw = amountPaidStr === "" ? 0 : parseInt(amountPaidStr, 10) || 0;

  // Kosong = otomatis 50%, diisi 0 = tanpa DP
  const previousDPRaw = previousDPStr === "" ? null : parseInt(previousDPStr, 10) || 0;

  // Voucher cuma aktif selama syarat paketnya terpenuhi
  const voucherCocok = useMemo(() => cariVoucherCocok(items, vouchers), [items, vouchers]);
  const voucherAktif = voucherKode !== "" && voucherCocok?.kode === voucherKode ? voucherCocok : null;
  const hasilVoucher = useMemo(
    () => (voucherAktif ? terapkanVoucher(items, voucherAktif, priceList) : null),
    [items, voucherAktif, priceList]
  );

  const resolvedItems: InvoiceItem[] = useMemo(() => {
    if (hasilVoucher) return hasilVoucher.items;
    return items
      .filter((item) => item.name !== "")
      .map((item) => {
        const price = getPriceByName(item.name, priceList) || 0;
        return { name: item.name, qty: item.qty, price, subtotal: price * item.qty };
      });
  }, [items, priceList, hasilVoucher]);

  const subtotal = useMemo(() => resolvedItems.reduce((sum, item) => sum + item.subtotal, 0), [resolvedItems]);

  const potonganVoucher = hasilVoucher?.potongan ?? 0;
  const discount = potonganVoucher + diskonManual;
  // Transaksi log masih sama persis dengan yang dulu dibuat pakai voucher
  const voucherLogBerlaku =
    voucherLog !== null && !voucherAktif && discount === voucherLog.diskon && subtotal === voucherLog.hargaAwal;
  const kodeDokumen = voucherAktif?.kode ?? (voucherLogBerlaku ? voucherLog!.kode : undefined);

  const total = useMemo(() => Math.max(0, subtotal - discount), [subtotal, discount]);

  // Auto DP = 50% of total (subtotal - discount)
  const dpAuto = Math.floor(total / 2);

  // Tagihan DP: pakai nominal Invoice DP dari log kalau ada, kalau tidak 50% dari total
  const dpDueRaw = dpDueStr === "" ? null : parseInt(dpDueStr, 10) || 0;
  const tagihanDP =
    dpDueRaw !== null
      ? dpDueRaw
      : logFill && logFill.group.invoiceDP > 0 && logFill.group.latest.hargaAkhir === total
      ? logFill.group.invoiceDP
      : dpAuto;
  const nominalWarning = paymentType === "DP" ? peringatanNominalDP(amountPaidRaw, tagihanDP, formatRupiah) : null;

  // Jumlah Terbayar - TIDAK auto 50% lagi, wajib diisi manual (0 jika kosong)
  const effectiveAmountPaid = amountPaidRaw;

  // DP Terbayar: kosong = belum pernah DP (0). Tidak pernah menebak separuh.
  const previousDP = previousDPRaw ?? 0;

  // Paid calculation:
  // - DP: user input (wajib diisi untuk receipt)
  // - Full Payment: Total - DP Terbayar
  const paid = useMemo(
    () =>
      paymentType === "DP"
        ? effectiveAmountPaid
        : Math.max(0, total - previousDP),
    [paymentType, effectiveAmountPaid, total, previousDP]
  );

  // For Full Payment: Total = Subtotal - Diskon (same as `total`)
  const displayTotal = total;

  // For DP: remaining shows what will remain after DP (50%) is paid
  // For Full Payment: remaining = Total - DP Terbayar
  const remaining = useMemo(
    () => paymentType === "Full Payment" ? Math.max(0, total - previousDP) : Math.max(0, total - tagihanDP),
    [paymentType, total, tagihanDP, previousDP]
  );

  const refreshPrices = useCallback(async () => {
    setPriceLoading(true);
    const result = await fetchPriceList();
    setPriceResult(result);
    setPriceLoading(false);
  }, []);

  const refreshVouchers = useCallback(async () => {
    if (!ambilPin()) return;
    try {
      setVouchers(await ambilVoucher());
    } catch (err) {
      // Tanpa voucher, form tetap jalan seperti biasa
      console.warn("Voucher tidak bisa dimuat:", err);
    }
  }, []);

  // Ambil harga terbaru dari Google Sheet setiap kali aplikasi dibuka
  useEffect(() => {
    refreshPrices();
    refreshVouchers();
  }, [refreshPrices, refreshVouchers]);

  // Paket diganti sampai syaratnya tidak terpenuhi: voucher dan item free ikut lepas
  useEffect(() => {
    if (voucherKode && !voucherAktif) {
      setVoucherKode("");
      setVoucherPesan(`Voucher ${voucherKode} dilepas karena paketnya berubah.`);
    }
  }, [voucherKode, voucherAktif]);

  const pakaiVoucher = (kode: string) => {
    if (voucherCocok?.kode !== kode) {
      setVoucherPesan(alasanTidakCocok(kode, items, vouchers));
      return;
    }
    setVoucherKode(kode);
    setVoucherPesan("");
    setVoucherLog(null);
    setDiscountStr(""); // diskon manual lama tidak ditumpuk dengan voucher
  };

  const addItem = () => setItems([...items, { name: "", qty: 1 }]);

  const removeItem = (index: number) => {
    if (items.length > 1) setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof FormItem, value: string | number) => {
    const updated = [...items];
    if (field === "qty") {
      updated[index] = { ...updated[index], qty: Math.max(1, Number(value)) };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setItems(updated);
  };

  const invFileName = invoiceData
    ? generateFileName("INV", invoiceData.paymentType, invoiceData.clientName, invoiceData.date) + ".pdf"
    : "Invoice.pdf";
  const rcpFileName = invoiceData
    ? generateFileName("RCP", invoiceData.paymentType, invoiceData.clientName, invoiceData.date) + ".pdf"
    : "Receipt.pdf";

  // Pembuat PDF (jsPDF, logo, font) cukup besar, jadi baru dimuat saat pertama kali download
  const muatPdf = () => import("../utils/pdfGenerator");
  const downloadInvoice = () => {
    if (!invoiceData) return;
    const data = invoiceData;
    muatPdf()
      .then((m) => m.generateInvoicePDF(data))
      .catch(() => showToast("PDF gagal dibuat. Periksa koneksi, lalu coba lagi.", false));
  };
  const downloadReceipt = () => {
    if (!invoiceData) return;
    const data = invoiceData;
    muatPdf()
      .then((m) => m.generateReceiptPDF(data))
      .catch(() => showToast("PDF gagal dibuat. Periksa koneksi, lalu coba lagi.", false));
  };
  // Mulai unduh pembuat PDF begitu dokumen jadi, supaya tombol download tetap terasa instan
  useEffect(() => {
    if (generated) muatPdf().catch(() => {});
  }, [generated]);

  // Simpan nama admin di perangkat, supaya tidak perlu diketik ulang
  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_NAME_KEY, adminName);
    } catch {
      // abaikan
    }
  }, [adminName]);

  const showToast = (text: string, ok: boolean) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), ok ? 3000 : 8000);
  };

  // Data yang dikirim ke Log Finance untuk dokumen ini
  const buildPayload = (data: InvoiceData, docKind: "invoice" | "receipt"): LogFinancePayload => {
    let nominalDokumen = data.amountPaid;
    if (docKind === "invoice") {
      nominalDokumen =
        data.paymentType === "DP" ? data.dpDue ?? 0 : Math.max(0, data.total - (data.previousDP ?? 0));
    }
    return {
      jenisDokumen: `${docKind === "invoice" ? "INVOICE" : "RECEIPT"}-${
        data.paymentType === "DP" ? "DP" : "FP"
      }` as JenisDokumen,
      tanggalDokumen: data.date,
      namaKlien: data.clientName,
      paket: joinItems(data.items.filter((it) => !isAddOn(it.name))),
      addOn: joinItems(data.items.filter((it) => isAddOn(it.name))),
      tanggalBooking: bookingDate,
      hargaAwal: data.subtotal,
      diskon: data.discount,
      hargaAkhir: data.total,
      nominalDokumen,
      sisaTagihan: data.remaining,
      // Keterangan tanggal hanya masuk ke log, tidak tampil di PDF
      catatan: [
        data.note,
        data.voucherKode ? catatanVoucher(data.voucherKode) : "",
        bookingBulanSaja ? "Tanggal shoot belum pasti" : "",
      ]
        .filter(Boolean)
        .join(" | "),
      dibuatOleh: adminName.trim(),
    };
  };

  // Buka pop-up, sambil cek apakah dokumen yang sama sudah pernah dicatat
  const openConfirm = async (docKind: "invoice" | "receipt") => {
    if (!invoiceData) return;
    cekAbort.current?.abort();
    const ctrl = new AbortController();
    cekAbort.current = ctrl;
    setConfirmDoc(docKind);
    setCekDobel({ status: "cek" });
    const timer = setTimeout(() => ctrl.abort(), CEK_DOBEL_TIMEOUT_MS);
    try {
      const payload = buildPayload(invoiceData, docKind);
      const row = cariDobel(payload, await cariLog(payload.namaKlien, ctrl.signal));
      if (cekAbort.current === ctrl) setCekDobel(row ? { status: "dobel", row } : { status: "aman" });
    } catch (err) {
      console.error("Cek dokumen dobel gagal:", err);
      if (cekAbort.current === ctrl) setCekDobel({ status: "gagal" });
    } finally {
      clearTimeout(timer);
    }
  };

  const closeConfirm = () => {
    const ctrl = cekAbort.current;
    cekAbort.current = null;
    ctrl?.abort();
    setConfirmDoc(null);
  };

  // Dokumen sudah tercatat: cukup download ulang PDF, tidak dikirim lagi
  const downloadOnly = () => {
    if (confirmDoc === "invoice") downloadInvoice();
    else downloadReceipt();
    closeConfirm();
  };

  // Klik "Ya, Kirim" di pop-up: kirim ke Log Finance, lalu download PDF
  const confirmSendAndDownload = async () => {
    if (!invoiceData || !confirmDoc) return;
    const docKind = confirmDoc;

    setSendingLog(true);
    const result = await sendLogFinance(buildPayload(invoiceData, docKind));
    setSendingLog(false);
    closeConfirm();

    if (result.ok) {
      showToast("✅ Tercatat di Log Finance", true);
    } else {
      console.error("Log Finance gagal:", result.error);
      showToast("⚠️ Log gagal terkirim, konfirmasi ke Finance", false);
    }
    if (docKind === "invoice") downloadInvoice();
    else downloadReceipt();
  };

  // Pilih transaksi dari Log Invoice: isi form otomatis
  const applyLogFill = (f: LogFill) => {
    setClientName(f.clientName);
    setSatuNama(false);
    setBookingDate(f.bookingDate || "");
    setBookingBulanSaja(false);
    setPaymentType(f.paymentType);
    setItems(f.items);
    setDiscountStr(f.discount > 0 ? String(f.discount) : "");
    setAmountPaidStr(f.amountPaid ? String(f.amountPaid) : "");
    setPreviousDPStr(f.previousDP !== null ? String(f.previousDP) : "");
    setDate(getTodayDate());
    setErrors([]);
    setLogFill(f);
    const kodeLama = kodeDariCatatan(f.group.latest.catatan);
    setVoucherKode("");
    setVoucherPesan("");
    setVoucherLog(
      kodeLama ? { kode: kodeLama, diskon: f.group.latest.diskon, hargaAwal: f.group.latest.hargaAwal } : null
    );
  };

  const resetInputFormState = () => {
    setLogFill(null);
    setClientName("");
    setDate(getTodayDate());
    setBookingDate("");
    setBookingBulanSaja(false);
    setSatuNama(false);
    setPaymentType("DP");
    setItems([{ name: "", qty: 1 }]);
    setDiscountStr("");
    setAmountPaidStr("");
    setPreviousDPStr("");
    setNote("");
    setErrors([]);
    setVoucherKode("");
    setVoucherPesan("");
    setVoucherLog(null);
  };

  const clearAllData = () => {
    if (!confirm("Hapus semua data pengisian yang sudah dimasukkan?")) return;
    resetInputFormState();
    setGenerated(false);
    setInvoiceData(null);
    setShowPriceManager(false);
  };

  // Kembali ke form, semua isian tetap ada
  const backToEdit = () => {
    setGenerated(false);
    setGeneratedType(null);
    setErrors([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    if (!confirm("Buat dokumen baru? Semua isian sekarang akan dihapus.")) return;
    setGenerated(false);
    setInvoiceData(null);
    setGeneratedType(null);
    resetInputFormState();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Validasi yang sama untuk Invoice dan Receipt
  const validasiUmum = (): string[] => {
    const errs: string[] = [];
    if (!clientName.trim()) errs.push("Nama client wajib diisi.");
    else if (!isNamaLengkap(clientName) && !satuNama)
      errs.push("Nama client minimal 2 kata. Tanyakan nama lengkapnya, atau centang konfirmasi kalau memang cuma 1 nama.");
    if (!date) errs.push("Tanggal wajib diisi.");
    if (!bookingDate) errs.push("Tanggal Booking (tanggal shoot) wajib diisi.");
    if (!adminName.trim()) errs.push("Nama Admin wajib diisi.");
    if (resolvedItems.length === 0) errs.push("Minimal 1 item harus dipilih.");
    if (discount < 0) errs.push("Diskon tidak boleh negatif.");
    if (discount > subtotal) errs.push("Diskon tidak boleh lebih besar dari Subtotal.");
    if (resolvedItems.length > 0 && total <= 0) errs.push("Total dokumen Rp0. Periksa lagi diskonnya.");
    return errs;
  };

  const inputCls =
    "w-full px-4 py-3 min-h-[44px] border border-gold-200 rounded-xl text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all bg-white hover:border-gold-300 active:border-gold-400";

  const dateInputCls =
    `${inputCls} block min-w-0 max-w-full px-3 pr-2 text-[15px] leading-tight [appearance:none] [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:p-0`;

  return (
    <div className="min-h-dvh bg-[#EFEEEB]">
      {/* Bar bawah: total selalu terlihat */}
      {!generated && resolvedItems.length > 0 && (
        <div
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-gold-200 bg-white/95 backdrop-blur"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Total</div>
              <div className="text-lg font-bold text-slate-800 leading-tight">{formatRupiah(total)}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                const b = document.getElementById("btn-generate-invoice") as HTMLButtonElement | null;
                if (b) b.click();
                else document.getElementById("tombol-generate")?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className="min-h-[46px] px-6 rounded-full emas-gradasi text-slate-900 font-semibold text-sm shadow-md shadow-gold-500/25"
            >
              Generate Invoice
            </button>
          </div>
        </div>
      )}

      {/* Header - Logo only */}
      <header className="bg-white border-b border-gold-200" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center gap-3">
          <img src={logoImg} alt="Arah Pulang" className="h-10 sm:h-12 w-auto" />
          <button
            onClick={() => setShowPriceManager(!showPriceManager)}
            className={`min-w-[44px] min-h-[44px] p-2.5 rounded-xl transition-colors border ${showPriceManager ? "bg-gold-100 border-gold-400 text-gold-700" : "border-gold-200 text-gold-700 hover:bg-gold-50 active:bg-gold-100 hover:border-gold-300"}`}
            title="Lihat Daftar Harga"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)" }}>
        {/* Headline below header */}
        {!generated && (
          <div className="text-center mb-8">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-gold-700 tracking-tight">Arah Pulang</h1>
            <p className="text-gold-700 text-base sm:text-lg font-medium mt-1">Invoice & Receipt</p>
          </div>
        )}

        {/* Price List Manager */}
        {showPriceManager && !generated && (
          <section className="bg-white rounded-xl shadow-sm border border-gold-200 p-5 sm:p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-1 flex items-center gap-2">
              <svg className="w-5 h-5 text-gold-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              Daftar Harga Paket
            </h2>
            <p className="text-sm text-slate-500 mb-4">Harga diambil otomatis dari Google Sheet.</p>
            <PriceListViewer
              priceList={priceList}
              source={priceResult.source}
              fetchedAt={priceResult.fetchedAt}
              loading={priceLoading}
              onRefresh={() => {
                refreshPrices();
                refreshVouchers();
              }}
            />
          </section>
        )}

        {!generated ? (
          <div className="space-y-6 pb-28">
            {!pinTersimpan && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900 mb-1">Masukkan PIN dulu</p>
                <p className="text-xs text-amber-800 mb-3">
                  PIN dipakai untuk mengambil daftar harga terbaru dan menilai diskon. Cukup sekali di perangkat ini.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={pinStr}
                    onChange={(e) => setPinStr(e.target.value)}
                    placeholder="PIN admin"
                    className="flex-1 px-4 py-3 min-h-[44px] border border-amber-300 rounded-xl text-[16px] sm:text-sm outline-none focus:border-amber-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = pinStr.trim();
                      if (!v) return;
                      simpanPin(v);
                      setPinTersimpan(v);
                      setPinStr("");
                      refreshPrices();
                      refreshVouchers();
                    }}
                    className="min-h-[44px] px-5 rounded-xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}

            {/* Errors */}
            {errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-red-800 font-semibold text-sm mb-2">Validasi Gagal:</p>
                <ul className="text-red-700 text-sm space-y-1">
                  {errors.map((e, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-red-400 mt-0.5">•</span>{e}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Client Info */}
            <section className="bg-white rounded-2xl shadow-sm border border-gold-200 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-7 h-7 border border-gold-300 bg-white text-slate-600 rounded-full flex items-center justify-center text-xs font-semibold">1</span>
                Informasi Client
              </h2>
              <ClientLogSearch priceList={priceList} onPick={applyLogFill} />
              {logFill && (
                <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-blue-800">
                      Diisi dari Log Invoice: {logFill.group.namaKlien.toUpperCase()}
                    </p>
                    <button
                      type="button"
                      onClick={() => setLogFill(null)}
                      className="shrink-0 text-blue-500 hover:text-blue-700 text-xs font-semibold"
                    >
                      Tutup
                    </button>
                  </div>
                  <p className="text-blue-700 mt-1">
                    Booking {formatTanggal(logFill.group.tanggalBooking)} · dokumen terakhir {logFill.group.latest.jenisDokumen}{" "}
                    {logFill.group.latest.noDokumen} · total {formatRupiah(logFill.group.latest.hargaAkhir)}
                    {logFill.group.dpTerbayar > 0 && <> · DP masuk {formatRupiah(logFill.group.dpTerbayar)}</>}
                  </p>
                  {logFill.missingItems.length > 0 && (
                    <p className="mt-2 text-red-600 font-medium">
                      ⚠️ Item ini tidak ada di daftar harga sekarang: {logFill.missingItems.join(", ")}. Pilih ulang item yang benar.
                    </p>
                  )}
                  {logFill.missingItems.length === 0 && subtotal !== logFill.group.latest.hargaAwal && (
                    <p className="mt-2 text-red-600 font-medium">
                      ⚠️ Subtotal sekarang {formatRupiah(subtotal)}, beda dengan di log {formatRupiah(logFill.group.latest.hargaAwal)}.
                      Harga paket mungkin sudah berubah. Cek lagi sebelum generate.
                    </p>
                  )}
                  {logFill.group.status === "lunas" && (
                    <p className="mt-2 text-red-600 font-medium">⚠️ Transaksi ini sudah punya Receipt FP (sudah lunas).</p>
                  )}
                  <p className="mt-2 text-blue-600 text-xs">Semua isian tetap bisa diubah. Cek lagi sebelum generate.</p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Nama Client</label>
                  <input 
                    type="text" 
                    value={clientName} 
                    onChange={(e) => {
                      setClientName(e.target.value.toUpperCase());
                      setSatuNama(false);
                    }}
                    placeholder="Masukkan nama client" 
                    className={`${inputCls} uppercase`} 
                  />
                  {clientName.trim() !== "" && !isNamaLengkap(clientName) && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      <p>Baru 1 kata. Tanyakan nama lengkapnya supaya tidak tertukar dengan klien lain.</p>
                      <label className="mt-1 flex min-h-[44px] items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={satuNama}
                          onChange={(e) => setSatuNama(e.target.checked)}
                          className="w-5 h-5 shrink-0 accent-gold-600"
                        />
                        Sudah ditanya, klien memang cuma punya 1 nama
                      </label>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Tanggal</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={dateInputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Tanggal Booking (tanggal shoot)</label>
                  {bookingBulanSaja ? (
                    <SelectField value={bookingDate} onChange={(e) => setBookingDate(e.target.value)}>
                      <option value="">Pilih bulan shoot</option>
                      {pilihanBulan(getTodayDate()).map((b) => (
                        <option key={b} value={b}>{formatTanggal(b).replace(/^\d+ /, "")}</option>
                      ))}
                    </SelectField>
                  ) : (
                    <input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className={dateInputCls} />
                  )}
                  <label className="flex min-h-[44px] items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bookingBulanSaja}
                      onChange={(e) => {
                        setBookingBulanSaja(e.target.checked);
                        setBookingDate("");
                      }}
                      className="w-5 h-5 shrink-0 accent-gold-600"
                    />
                    Baru tahu bulannya (dicatat tanggal 01)
                  </label>
                  {!bookingBulanSaja && bookingDate !== "" && bookingDate === date && (
                    <p className="text-xs text-amber-700 font-medium mb-1">
                      ⚠️ Sama dengan tanggal dokumen. Isi tanggal shoot, bukan tanggal DP.
                    </p>
                  )}
                  <p className="text-xs text-slate-400">Untuk Log Finance, tidak tampil di PDF</p>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Nama Admin</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Nama pembuat dokumen"
                    className={inputCls}
                  />
                  <p className="text-xs text-slate-400 mt-1">Tersimpan otomatis di perangkat ini</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Jenis Pembayaran</label>
                  <div className="grid grid-cols-2 gap-1 rounded-full bg-gold-50 border border-gold-200 p-1">
                    <button
                      type="button"
                      onClick={() => setPaymentType("DP")}
                      className={`min-h-[42px] py-2.5 px-4 rounded-full font-semibold text-sm transition-all ${
                        paymentType === "DP"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      DP (Down Payment)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentType("Full Payment")}
                      className={`min-h-[42px] py-2.5 px-4 rounded-full font-semibold text-sm transition-all ${
                        paymentType === "Full Payment"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Full Payment
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Items */}
            <section className="bg-white rounded-2xl shadow-sm border border-gold-200 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-7 h-7 border border-gold-300 bg-white text-slate-600 rounded-full flex items-center justify-center text-xs font-semibold">2</span>
                Daftar Item
              </h2>

              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={index} className="bg-gold-50/50 border border-gold-100 rounded-xl p-4 space-y-3">
                    {/* Paket selector */}
                    <div>
                      <label className="block text-xs font-semibold text-gold-700 mb-1.5 uppercase tracking-wide">Paket / Add-on</label>
                      <PackageSearch
                        value={item.name}
                        options={priceList}
                        onChange={(name) => updateItem(index, "name", name)}
                      />
                    </div>

                    {/* Qty + Subtotal + Hapus */}
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <div className="w-full sm:w-auto">
                        <label className="block text-xs font-semibold text-gold-700 mb-1.5 uppercase tracking-wide">Qty</label>
                        <QtyStepper value={item.qty} onChange={(val) => updateItem(index, "qty", val)} />
                      </div>
                      <div className="w-full sm:flex-1 text-left sm:text-right">
                        <label className="block text-xs font-semibold text-gold-700 mb-1.5 uppercase tracking-wide">Subtotal</label>
                        <p className="py-2.5 text-base font-bold text-gold-700">
                          {item.name && getPriceByName(item.name, priceList)
                            ? formatRupiah((getPriceByName(item.name, priceList) || 0) * item.qty)
                            : "—"}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(index)}
                        disabled={items.length <= 1}
                        className="self-start sm:self-auto min-w-[44px] min-h-[44px] px-3 py-2.5 text-red-400 hover:text-red-600 hover:bg-red-50 active:bg-red-100 rounded-xl transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={addItem}
                className="mt-4 w-full min-h-[44px] py-2.5 text-sm text-gold-600 hover:text-gold-700 hover:bg-gold-50 active:bg-gold-100 font-semibold flex items-center justify-center gap-1.5 transition-colors border border-dashed border-gold-300 rounded-xl"
              >
                <span className="text-lg leading-none">+</span> Tambah Item
              </button>

              {voucherLogBerlaku ? (
                <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  Transaksi ini memakai voucher <b>{voucherLog!.kode}</b>. Item free dan potongannya sudah ikut dari log.
                </p>
              ) : (
                vouchers.length > 0 && (
                  <VoucherBox
                    cocok={voucherCocok}
                    aktif={voucherAktif}
                    potongan={potonganVoucher}
                    pesan={voucherPesan}
                    onPakai={() => voucherCocok && pakaiVoucher(voucherCocok.kode)}
                    onKetik={pakaiVoucher}
                    onLepas={() => setVoucherKode("")}
                  />
                )
              )}
            </section>

            {/* Payment */}
            <section className="bg-white rounded-2xl shadow-sm border border-gold-200 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-7 h-7 border border-gold-300 bg-white text-slate-600 rounded-full flex items-center justify-center text-xs font-semibold">3</span>
                Pembayaran
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">
                    {voucherAktif ? "Diskon tambahan di luar voucher (Rp)" : "Diskon (Rp)"}
                  </label>
                  <NumInput value={formatRupiahInput(discountStr)} onChange={(val) => setDiscountStr(val.replace(/\D/g, ""))} min={0} placeholder="0" className={inputCls} />
                </div>
                {paymentType === "DP" && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Jumlah Terbayar</label>
                    <NumInput
                      value={formatRupiahInput(amountPaidStr)}
                      onChange={(val) => setAmountPaidStr(val.replace(/\D/g, ""))}
                      min={0}
                      placeholder={`0`}
                      className={inputCls}
                    />
                    <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Wajib diisi untuk membuat Receipt
                    </p>
                  </div>
                )}
                {paymentType === "DP" && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">DP Ditagih</label>
                    <NumInput
                      value={formatRupiahInput(dpDueStr)}
                      onChange={(val) => setDpDueStr(val.replace(/\D/g, ""))}
                      min={0}
                      placeholder={formatRupiah(tagihanDP)}
                      className={inputCls}
                    />
                    <p className="text-xs text-slate-500 mt-1.5">
                      Nominal DP yang ditulis di invoice. Kosong = separuh total.
                    </p>
                    {nominalWarning && (
                      <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        ⚠️ {nominalWarning}
                      </p>
                    )}
                  </div>
                )}
                {paymentType === "Full Payment" && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">
                      DP Terbayar
                    </label>
                    <NumInput
                      value={formatRupiahInput(previousDPStr)}
                      onChange={(val) => setPreviousDPStr(val.replace(/\D/g, ""))}
                      min={0}
                      placeholder="0"
                      className={inputCls}
                    />
                    <p className="text-xs text-slate-500 mt-1.5">
                      Isi kalau client sudah pernah DP sebelumnya. Kosong = belum pernah DP.
                    </p>
                  </div>
                )}
              </div>

              {/* Harga voucher sudah disetujui di sheet, jadi tidak dinilai ulang per item */}
              {!kodeDokumen ? (
                <div className="mb-6">
                  <DiscountCalculator
                    items={resolvedItems}
                    discount={discount}
                    onChangeDiscount={(rp) => setDiscountStr(rp > 0 ? String(rp) : "")}
                  />
                </div>
              ) : (
                voucherAktif &&
                diskonManual > 0 && (
                  <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Ada diskon {formatRupiah(diskonManual)} di luar voucher. Diskusikan dulu sebelum dikirim ke klien.
                  </p>
                )
              )}

              {/* Note Field */}
              <div className="mb-6">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-1.5">Catatan (Opsional)</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 min-h-[96px] border border-gold-200 rounded-xl text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all bg-white hover:border-gold-300 active:border-gold-400 resize-none"
                  placeholder="Tambahkan catatan untuk invoice/receipt..."
                />
              </div>

              {/* ===== Summary Preview ===== */}
              <div className="bg-gold-50 rounded-xl p-5 space-y-3 border border-gold-200">
                <h3 className="text-sm font-semibold text-gold-700 uppercase tracking-wide mb-2">Ringkasan</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="text-slate-700 font-medium">{formatRupiah(subtotal)}</span>
                </div>
                {rincianDiskon({
                  discount,
                  voucherKode: kodeDokumen,
                  voucherPotongan: voucherAktif ? potonganVoucher : discount,
                }).map((d) => (
                  <div key={d.label} className="flex justify-between gap-3 text-sm">
                    <span className="text-slate-500 break-words">{d.label}</span>
                    <span className="shrink-0 text-red-500 font-medium">- {formatRupiah(d.nilai)}</span>
                  </div>
                ))}
                <div className="border-t border-gold-300 pt-3 flex justify-between text-base">
                  <span className="font-bold text-slate-800">Total</span>
                  <span className="font-bold text-gold-700 text-lg">
                    {formatRupiah(total)}
                  </span>
                </div>
                {paymentType === "DP" && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">DP Ditagih</span>
                    <span className="text-gold-600 font-medium">{formatRupiah(tagihanDP)}</span>
                  </div>
                )}
                {paymentType === "Full Payment" && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">DP Terbayar</span>
                    <span className="text-gold-600 font-medium">
                      {previousDP > 0 ? `- ${formatRupiah(previousDP)}` : "Tanpa DP"}
                    </span>
                  </div>
                )}
                {/* Sisa Bayar - always visible */}
                <div className="border-t border-gold-300 pt-3 flex justify-between text-base">
                  <span className="font-bold text-slate-800">Sisa Bayar</span>
                  <span className={`font-bold text-lg ${remaining > 0 ? "text-red-500" : "text-green-600"}`}>
                    {formatRupiah(remaining)}
                  </span>
                </div>
              </div>
            </section>

            {/* Action Buttons - Generate Invoice and Receipt separated */}
            <div id="tombol-generate" className="space-y-3 scroll-mt-24">
              {/* Validation Errors */}
              {errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-red-800 font-semibold text-sm mb-2">Validasi Gagal:</p>
                  <ul className="text-red-700 text-sm space-y-1">
                    {errors.map((e, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-red-400 mt-0.5">•</span>{e}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={clearAllData}
                  className="w-full min-h-[44px] py-3 border border-red-200 text-red-600 hover:bg-red-50 active:bg-red-100 font-semibold rounded-xl transition-colors"
                >
                  Hapus Semua Data
                </button>
                <button
                  onClick={() => {
                    const errs = validasiUmum();
                    
                    // Full Payment: previousDP cannot exceed total
                    if (paymentType === "Full Payment" && previousDP > total) {
                      errs.push("DP Terbayar tidak boleh lebih besar dari Total.");
                    }

                    if (errs.length > 0) {
                      setErrors(errs);
                      return;
                    }

                    const invNumber = generateInvoiceNumber();
                    const rcpNumber = generateReceiptNumber(invNumber);
                    
                    // For Invoice: amountPaid = 0 (no payment made)
                    // remaining should match summary:
                    // - DP: total - dpAuto (50% reference)
                    // - Full Payment: displayTotal
                    const invoiceRemaining = paymentType === "Full Payment" ? Math.max(0, total - previousDP) : Math.max(0, total - dpAuto);
                    
                    const data: InvoiceData = {
                      invoiceNumber: invNumber,
                      receiptNumber: rcpNumber,
                      clientName: clientName.trim(),
                      date,
                      paymentType,
                      items: resolvedItems,
                      discount,
                      voucherKode: kodeDokumen,
                      voucherPotongan: voucherAktif ? potonganVoucher : kodeDokumen ? discount : undefined,
                      amountPaid: 0,
                      previousDP: paymentType === "Full Payment" ? previousDP : undefined,
                      dpDue: paymentType === "DP" ? tagihanDP : undefined,
                      subtotal,
                      total,
                      remaining: invoiceRemaining,
                      note: note.trim(),
                    };

                    setInvoiceData(data);
                    setGenerated(true);
                    setGeneratedType("invoice");
                  }}
                  id="btn-generate-invoice"
                  className="w-full min-h-[44px] py-4 emas-gradasi text-slate-900 font-bold rounded-full text-base transition-all shadow-md shadow-gold-500/25"
                >
                  Generate Invoice
                </button>
                <button
                  onClick={() => {
                    const errs = validasiUmum();
                    
                    // For DP: Jumlah Terbayar wajib diisi
                    // For Full Payment: need previousDP to calculate
                    if (paymentType === "DP") {
                      if (effectiveAmountPaid <= 0) {
                        errs.push("Jumlah Terbayar wajib diisi untuk membuat Receipt.");
                      }
                      if (effectiveAmountPaid > total) {
                        errs.push("Jumlah Terbayar tidak boleh lebih besar dari Total.");
                      }
                    } else if (paymentType === "Full Payment") {
                      if (previousDP > total) {
                        errs.push("DP Terbayar tidak boleh lebih besar dari Total.");
                      }
                    }

                    if (errs.length > 0) {
                      setErrors(errs);
                      return;
                    }

                    const invNumber = generateInvoiceNumber();
                    const rcpNumber = generateReceiptNumber(invNumber);
                    
                    // For Receipt: use the paid amount
                    const receiptAmount = paymentType === "Full Payment" ? Math.max(0, total - previousDP) : effectiveAmountPaid;
                    
                    // For DP: remaining = total - actual amount paid
                    // For Full Payment: remaining = Total - DP Terbayar
                    const receiptRemaining = paymentType === "Full Payment" ? 0 : Math.max(0, total - receiptAmount);
                    
                    const data: InvoiceData = {
                      invoiceNumber: invNumber,
                      receiptNumber: rcpNumber,
                      clientName: clientName.trim(),
                      date,
                      paymentType,
                      items: resolvedItems,
                      discount,
                      voucherKode: kodeDokumen,
                      voucherPotongan: voucherAktif ? potonganVoucher : kodeDokumen ? discount : undefined,
                      amountPaid: receiptAmount,
                      previousDP: paymentType === "Full Payment" ? previousDP : undefined,
                      subtotal,
                      total,
                      remaining: receiptRemaining,
                      note: note.trim(),
                    };

                    setInvoiceData(data);
                    setGenerated(true);
                    setGeneratedType("receipt");
                  }}
                  className="w-full min-h-[44px] py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold rounded-xl text-base transition-colors shadow-lg shadow-emerald-500/20"
                >
                  Generate Receipt
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ===== Preview & Download ===== */
          <div className="space-y-6">
            <div className="bg-gold-50 border border-gold-200 rounded-xl p-5 text-center">
              <div className="w-14 h-14 bg-gold-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-7 h-7 text-gold-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gold-800 mb-1 font-serif">Dokumen Berhasil Dibuat!</h2>
              <p className="text-gold-600 text-sm">
                {generatedType === "receipt" ? "Receipt siap diunduh" : generatedType === "invoice" ? "Invoice siap diunduh" : "Invoice dan Receipt siap diunduh"}
              </p>
            </div>

            {/* Invoice Preview - Show only if Invoice was generated */}
            {invoiceData && (generatedType === "invoice" || generatedType === "both") && (
              <div className="bg-white rounded-xl shadow-sm border border-gold-200 overflow-hidden">
                <div className="emas-gradasi text-slate-900 px-5 sm:px-6 py-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl font-bold font-serif">INVOICE</h3>
                    </div>
                    <span className="text-xs text-gold-100">{invFileName}</span>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <div><span className="text-slate-500">Client:</span> <span className="font-medium text-slate-800">{invoiceData.clientName}</span></div>
                    <div><span className="text-slate-500">Tanggal:</span> <span className="font-medium text-slate-800">{formatTanggal(invoiceData.date)}</span></div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gold-50">
                          <th className="text-left p-2.5 text-gold-700 font-semibold rounded-l-lg">Item</th>
                          <th className="text-center p-2.5 text-gold-700 font-semibold">Qty</th>
                          <th className="text-right p-2.5 text-gold-700 font-semibold">Harga</th>
                          <th className="text-right p-2.5 text-gold-700 font-semibold rounded-r-lg">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceData.items.map((item, i) => (
                          <tr key={i} className="border-b border-gold-100">
                            <td className="p-2.5 text-slate-800">{item.name}</td>
                            <td className="p-2.5 text-center text-slate-600">{item.qty}</td>
                            <td className="p-2.5 text-right text-slate-600">{formatRupiah(item.price)}</td>
                            <td className="p-2.5 text-right font-medium text-slate-800">{formatRupiah(item.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="bg-gold-50 rounded-lg p-4 space-y-2 text-sm border border-gold-100">
                    <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{formatRupiah(invoiceData.subtotal)}</span></div>
                    {rincianDiskon(invoiceData).map((d) => (
                      <div key={d.label} className="flex justify-between gap-3"><span className="text-slate-500 break-words">{d.label}</span><span className="shrink-0 text-red-500">- {formatRupiah(d.nilai)}</span></div>
                    ))}
                    <div className="border-t border-gold-200 pt-2 flex justify-between font-bold text-base">
                      <span className="text-slate-800">Total</span>
                      <span className="text-gold-700">{formatRupiah(invoiceData.total)}</span>
                    </div>
                    {invoiceData.paymentType === "Full Payment" && invoiceData.previousDP !== undefined ? (
                      invoiceData.previousDP > 0 ? (
                        <>
                          <div className="flex justify-between"><span className="text-slate-500">DP Terbayar</span><span className="text-green-600 font-medium">- {formatRupiah(invoiceData.previousDP)}</span></div>
                          <div className="border-t border-gold-200 pt-2 flex justify-between font-bold">
                            <span className="text-slate-800">Sisa Bayar (Pelunasan)</span>
                            <span className="text-red-500">{formatRupiah(invoiceData.remaining)}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between"><span className="text-slate-500">DP</span><span className="text-slate-500 font-medium">Tanpa DP</span></div>
                          <div className="border-t border-gold-200 pt-2 flex justify-between font-bold">
                            <span className="text-slate-800">Jumlah Harus Dibayar</span>
                            <span className="text-red-500">{formatRupiah(invoiceData.remaining)}</span>
                          </div>
                        </>
                      )
                    ) : invoiceData.dpDue !== undefined ? (
                      <>
                        <div className="flex justify-between"><span className="text-slate-500">DP yang harus dibayar</span><span className="text-green-600 font-medium">{formatRupiah(invoiceData.dpDue)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between font-bold">
                          <span className="text-slate-800">Sisa setelah DP</span>
                          <span className="text-red-500">{formatRupiah(invoiceData.remaining)}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between"><span className="text-slate-500">Terbayar</span><span className="text-green-600 font-medium">{formatRupiah(invoiceData.amountPaid)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between font-bold">
                          <span className="text-slate-800">Sisa Bayar</span>
                          <span className={`${invoiceData.remaining > 0 ? "text-red-500" : "text-green-600"}`}>{formatRupiah(invoiceData.remaining)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Receipt Preview - Show only if Receipt was generated */}
            {invoiceData && (generatedType === "receipt" || generatedType === "both") && (
              <div className="bg-white rounded-xl shadow-sm border border-gold-200 overflow-hidden">
                <div className="emas-gradasi text-slate-900 px-5 sm:px-6 py-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl font-bold font-serif">RECEIPT</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gold-200">{rcpFileName}</span>
                      <span className="px-3 py-1 bg-white text-gold-700 rounded-full text-xs font-bold">PAID</span>
                    </div>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <div><span className="text-slate-500">Client:</span> <span className="font-medium text-slate-800">{invoiceData.clientName}</span></div>

                  </div>
                  <div className="bg-gold-50 rounded-lg p-4 space-y-3 text-sm border border-gold-100">
                    <div className="flex justify-between"><span className="text-slate-500">Total Transaksi</span><span className="font-bold text-slate-800">{formatRupiah(invoiceData.total)}</span></div>
                    {invoiceData.paymentType === "Full Payment" && invoiceData.previousDP !== undefined && invoiceData.previousDP > 0 ? (
                      <>
                        <div className="border-t border-gold-200 pt-2 flex justify-between"><span className="text-slate-500">DP Terbayar</span><span className="text-green-600 font-bold">- {formatRupiah(invoiceData.previousDP)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between"><span className="text-slate-500">Pelunasan</span><span className="text-green-600 font-bold">{formatRupiah(invoiceData.amountPaid)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between">
                          <span className="text-slate-500">Sisa Pembayaran</span>
                          <span className="font-bold text-green-600">{formatRupiah(invoiceData.remaining)}</span>
                        </div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between">
                          <span className="text-slate-500">Status</span>
                          <span className="text-green-600 font-bold">Lunas</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="border-t border-gold-200 pt-2 flex justify-between"><span className="text-slate-500">Jumlah Dibayar</span><span className="text-green-600 font-bold">{formatRupiah(invoiceData.amountPaid)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between">
                          <span className="text-slate-500">Sisa Pembayaran</span>
                          <span className={`font-bold ${invoiceData.remaining > 0 ? "text-red-500" : "text-green-600"}`}>{formatRupiah(invoiceData.remaining)}</span>
                        </div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between">
                          <span className="text-slate-500">Status</span>
                          <span className="text-green-600 font-bold">{invoiceData.remaining > 0 ? "Sebagian Dibayar (DP)" : "Lunas"}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {invoiceData && generatedType === "receipt" && invoiceData.paymentType === "DP" && (
              <p className="text-xs text-center text-slate-500">
                PDF Receipt DP sudah termasuk halaman Terms &amp; Conditions.
              </p>
            )}

            {/* Download Buttons - Show based on what was generated */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(generatedType === "invoice" || generatedType === "both") && (
                <button onClick={() => openConfirm("invoice")} className="flex items-center justify-center gap-2 py-3 bg-gold-600 hover:bg-gold-700 text-white font-semibold rounded-xl transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Invoice.pdf
                </button>
              )}
              {(generatedType === "receipt" || generatedType === "both") && (
                <button onClick={() => openConfirm("receipt")} className="flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Receipt.pdf
                </button>
              )}
            </div>

            {/* File name info */}
            <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 text-sm text-gold-700 text-center space-y-1">
              <p className="font-medium">Format Nama File:</p>
              <p className="font-mono text-gold-800">{invFileName}</p>
              <p className="font-mono text-gold-800">{rcpFileName}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button onClick={backToEdit} className="w-full min-h-[44px] py-3 border border-gold-300 hover:border-gold-400 hover:bg-gold-50 text-gold-700 font-semibold rounded-xl transition-colors">
                ← Kembali &amp; Edit
              </button>
              <button onClick={resetForm} className="w-full min-h-[44px] py-3 border border-red-200 hover:bg-red-50 text-red-600 font-semibold rounded-xl transition-colors">
                Buat Dokumen Baru
              </button>
            </div>
          </div>
        )}

        {/* ===== Pop-up: Kirim ke Log Finance? ===== */}
        {confirmDoc && (
          <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-2">
                {cekDobel.status === "dobel" ? "Dokumen ini sudah pernah dicatat" : "Kirim ke Log Finance?"}
              </h3>
              {invoiceData && (
                <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-gold-50 border border-gold-100 p-3 text-left text-sm">
                  <dt className="text-slate-500">Klien</dt>
                  <dd className="font-semibold text-slate-800 break-words">{invoiceData.clientName}</dd>
                  <dt className="text-slate-500">Dokumen</dt>
                  <dd className="text-slate-800">{buildPayload(invoiceData, confirmDoc).jenisDokumen}</dd>
                  <dt className="text-slate-500">Nominal</dt>
                  <dd className="font-semibold text-slate-800">
                    {formatRupiah(buildPayload(invoiceData, confirmDoc).nominalDokumen)}
                  </dd>
                  <dt className="text-slate-500">Shoot</dt>
                  <dd className="text-slate-800">
                    {bookingBulanSaja
                      ? `${formatTanggal(bookingDate).replace(/^\d+ /, "")} (tanggal belum pasti)`
                      : formatTanggal(bookingDate)}
                  </dd>
                </dl>
              )}
              {confirmDoc === "receipt" && nominalWarning && (
                <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800">
                  ⚠️ {nominalWarning}
                </p>
              )}
              {cekDobel.status === "dobel" && cekDobel.row ? (
                <p className="text-sm text-red-700 mb-4 text-left">
                  Klien, jenis, item, dan nominalnya sama dengan {cekDobel.row.noDokumen || "dokumen di log"} tanggal{" "}
                  {formatTanggal(cekDobel.row.tanggalDokumen)}. Kalau cuma butuh PDF-nya lagi, pilih "Download PDF saja".
                </p>
              ) : (
                <p className="text-sm text-slate-500 mb-4">
                  {cekDobel.status === "cek"
                    ? "Mengecek dokumen dobel di log..."
                    : cekDobel.status === "gagal"
                    ? "Tidak bisa mengecek dokumen dobel. Pastikan dokumen ini belum pernah dikirim."
                    : "Pastikan data sudah benar sebelum dikirim."}
                </p>
              )}
              {cekDobel.status === "dobel" && (
                <button
                  type="button"
                  disabled={sendingLog}
                  onClick={downloadOnly}
                  className="mb-3 w-full min-h-[44px] py-3 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-semibold disabled:opacity-60"
                >
                  Download PDF saja
                </button>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={sendingLog}
                  onClick={closeConfirm}
                  className="min-h-[44px] py-3 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={sendingLog || cekDobel.status === "cek"}
                  onClick={confirmSendAndDownload}
                  className={`min-h-[44px] py-3 rounded-xl font-semibold disabled:opacity-60 disabled:cursor-wait ${
                    cekDobel.status === "dobel"
                      ? "border border-red-200 text-red-600 hover:bg-red-50"
                      : "bg-gold-600 hover:bg-gold-700 text-white"
                  }`}
                >
                  {sendingLog ? "Mengirim..." : cekDobel.status === "cek" ? "Mengecek..." : cekDobel.status === "dobel" ? "Tetap kirim" : "Ya, Kirim"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== Notifikasi Log Finance ===== */}
        {toast && (
          <div
            className={`fixed left-1/2 -translate-x-1/2 bottom-6 z-50 px-5 py-3 rounded-xl text-white text-sm font-medium shadow-lg ${
              toast.ok ? "bg-green-700" : "bg-red-700"
            }`}
          >
            {toast.text}
          </div>
        )}
      </main>
    </div>
  );
}
