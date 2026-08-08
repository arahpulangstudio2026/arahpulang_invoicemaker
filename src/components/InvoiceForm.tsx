import { useState, useMemo, useCallback } from "react";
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
  loadPriceList,
  savePriceList,
  resetPriceList,
  generateFileName,
} from "../types/invoice";
import { generateInvoicePDF, generateReceiptPDF } from "../utils/pdfGenerator";
import logoImg from "../assets/logo-arahpulang.png";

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
        className={`appearance-none w-full pl-4 pr-10 min-h-[44px] py-3 border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm font-medium
          focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all
          bg-white hover:border-gold-300 active:border-gold-400 cursor-pointer ${className}`}
      >
        {children}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
        <ChevronDown className="w-5 h-5 text-gold-500" />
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
    <div className="flex items-center border-2 border-gold-200 rounded-xl overflow-hidden bg-white hover:border-gold-300 transition-all min-h-[44px]">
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

/* ===== Price List Management Component ===== */
function PriceListManager({
  priceList,
  onUpdate,
  onReset,
}: {
  priceList: PriceItem[];
  onUpdate: (list: PriceItem[]) => void;
  onReset: () => void;
}) {
  const [editing, setEditing] = useState<PriceItem[]>([]);
  const [newItem, setNewItem] = useState({ name: "", price: "" });
  const [showEditor, setShowEditor] = useState(false);

  const startEdit = () => {
    setEditing(priceList.map((p) => ({ ...p })));
    setShowEditor(true);
  };

  const cancelEdit = () => {
    setEditing([]);
    setNewItem({ name: "", price: "" });
    setShowEditor(false);
  };

  const updateEditItem = (index: number, field: keyof PriceItem, value: string) => {
    const updated = [...editing];
    if (field === "price") {
      const num = parseInt(value.replace(/\D/g, ""), 10) || 0;
      updated[index] = { ...updated[index], price: num };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setEditing(updated);
  };

  const removeEditItem = (index: number) => {
    setEditing(editing.filter((_, i) => i !== index));
  };

  const addEditItem = () => {
    const name = newItem.name.trim();
    const price = parseInt(newItem.price.replace(/\D/g, ""), 10) || 0;
    if (name && price > 0) {
      setEditing([...editing, { name, price }]);
      setNewItem({ name: "", price: "" });
    }
  };

  const saveEdit = () => {
    const valid = editing.filter((p) => p.name.trim() !== "" && p.price > 0);
    if (valid.length > 0) {
      onUpdate(valid);
    }
    setShowEditor(false);
    setEditing([]);
  };

  return (
    <div className="space-y-4">
      {!showEditor && (
        <>
          <div className="space-y-2">
            {priceList.map((p, i) => (
              <div key={i} className="flex justify-between items-center bg-gold-50 px-4 py-2.5 rounded-lg text-sm border border-gold-100">
                <span className="text-slate-700 font-medium">{p.name}</span>
                <span className="text-gold-700 font-semibold">{formatRupiah(p.price)}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={startEdit} className="flex-1 min-h-[44px] py-2.5 bg-gold-600 hover:bg-gold-700 active:bg-gold-800 text-white font-medium rounded-lg text-sm transition-colors">
              Edit Daftar Harga
            </button>
            <button
              onClick={() => { if (confirm("Reset ke daftar harga default? Semua perubahan akan hilang.")) onReset(); }}
              className="min-h-[44px] px-4 py-2.5 border border-gold-300 hover:bg-gold-50 active:bg-gold-100 text-gold-700 font-medium rounded-lg text-sm transition-colors"
            >
              Reset
            </button>
          </div>
        </>
      )}

      {showEditor && (
        <>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {editing.map((p, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input type="text" value={p.name} onChange={(e) => updateEditItem(i, "name", e.target.value)}
                  className="flex-1 min-h-[44px] px-3 py-2 border border-slate-300 rounded-lg text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none" placeholder="Nama paket" />
                <input type="text" inputMode="numeric" value={p.price || ""} onChange={(e) => updateEditItem(i, "price", e.target.value)}
                  className="w-36 min-h-[44px] px-3 py-2 border border-slate-300 rounded-lg text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none text-right" placeholder="Harga" />
                <button onClick={() => removeEditItem(i)} className="min-w-[44px] min-h-[44px] px-2 py-2 text-red-400 hover:text-red-600 hover:bg-red-50 active:bg-red-100 rounded-lg transition-colors">✕</button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 items-center pt-2 border-t border-gold-200">
            <input type="text" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="flex-1 min-h-[44px] px-3 py-2 border border-slate-300 rounded-lg text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none" placeholder="Nama paket baru" />
            <input type="text" inputMode="numeric" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
              className="w-36 min-h-[44px] px-3 py-2 border border-slate-300 rounded-lg text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none text-right" placeholder="Harga" />
            <button onClick={addEditItem} className="min-h-[44px] px-3 py-2 text-gold-700 hover:bg-gold-50 active:bg-gold-100 border border-gold-300 rounded-lg text-sm font-medium transition-colors">+ Tambah</button>
          </div>
          <div className="flex gap-2">
            <button onClick={saveEdit} className="flex-1 min-h-[44px] py-2.5 bg-gold-600 hover:bg-gold-700 active:bg-gold-800 text-white font-medium rounded-lg text-sm transition-colors">Simpan Perubahan</button>
            <button onClick={cancelEdit} className="min-h-[44px] px-4 py-2.5 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 text-slate-600 font-medium rounded-lg text-sm transition-colors">Batal</button>
          </div>
        </>
      )}
    </div>
  );
}

/* ===== Numeric Input helper (fix: no stuck 0) ===== */
function NumInput({
  value,
  onChange,
  min,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  min?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      value={value}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^0-9]/g, "");
        if (raw === "") {
          onChange("");
        } else {
          const num = parseInt(raw, 10);
          if (min !== undefined && num < min) return;
          onChange(raw);
        }
      }}
      onFocus={(e) => {
        if (e.target.value === "0") e.target.select();
      }}
      placeholder={placeholder || "0"}
      className={className}
    />
  );
}

const getTodayDate = () => {
  const now = new Date();
  return now.toISOString().slice(0, 10);
};

/* ===== Main Invoice Form ===== */
export default function InvoiceForm() {
  const [priceList, setPriceList] = useState<PriceItem[]>(() => loadPriceList());
  const [showPriceManager, setShowPriceManager] = useState(false);
  const [clientName, setClientName] = useState("");
  const [date, setDate] = useState(() => getTodayDate());
  const [paymentType, setPaymentType] = useState<PaymentType>("DP");
  const [previousDPStr, setPreviousDPStr] = useState("");
  const [items, setItems] = useState<FormItem[]>([{ name: "", qty: 1 }]);
  const [discountStr, setDiscountStr] = useState("");
  const [amountPaidStr, setAmountPaidStr] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  
  // Track what was generated: 'invoice', 'receipt', or 'both'
  const [generatedType, setGeneratedType] = useState<"invoice" | "receipt" | "both" | null>(null);

  const discount = discountStr === "" ? 0 : parseInt(discountStr, 10) || 0;
  const amountPaidRaw = amountPaidStr === "" ? 0 : parseInt(amountPaidStr, 10) || 0;

  const previousDPRaw = previousDPStr === "" ? 0 : parseInt(previousDPStr, 10) || 0;

  // Subtotal calculation
  const subtotal = useMemo(() => {
    return items
      .filter((item) => item.name !== "")
      .reduce((sum, item) => {
        const price = getPriceByName(item.name, priceList) || 0;
        return sum + price * item.qty;
      }, 0);
  }, [items, priceList]);

  const resolvedItems: InvoiceItem[] = useMemo(() => {
    return items
      .filter((item) => item.name !== "")
      .map((item) => {
        const price = getPriceByName(item.name, priceList) || 0;
        return { name: item.name, qty: item.qty, price, subtotal: price * item.qty };
      });
  }, [items, priceList]);

  const total = useMemo(() => Math.max(0, subtotal - discount), [subtotal, discount]);

  // Auto DP = 50% of total (subtotal - discount)
  const dpAuto = Math.floor(total / 2);

  // Jumlah Terbayar - TIDAK auto 50% lagi, wajib diisi manual (0 jika kosong)
  const effectiveAmountPaid = amountPaidRaw;

  // DP Terbayar: auto 50% of total when field is empty, otherwise use entered value
  const previousDP = previousDPRaw > 0 ? previousDPRaw : Math.floor(total / 2);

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
    () => paymentType === "Full Payment" ? Math.max(0, total - previousDP) : Math.max(0, total - dpAuto),
    [paymentType, total, dpAuto, previousDP]
  );

  const handlePriceListUpdate = useCallback((list: PriceItem[]) => {
    setPriceList(list);
    savePriceList(list);
  }, []);

  const handlePriceListReset = useCallback(() => {
    const def = resetPriceList();
    setPriceList(def);
  }, []);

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

  const validate = useCallback((): string[] => {
    const errs: string[] = [];
    if (!clientName.trim()) errs.push("Nama client wajib diisi.");
    if (!date) errs.push("Tanggal wajib diisi.");
    if (resolvedItems.length === 0) errs.push("Minimal 1 item harus dipilih.");

    const invalidItems = items.filter(
      (item) => item.name !== "" && getPriceByName(item.name, priceList) === undefined
    );
    if (invalidItems.length > 0) {
      errs.push("Item tidak sesuai daftar paket: " + invalidItems.map((i) => i.name).join(", "));
    }

    if (discount < 0) errs.push("Diskon tidak boleh negatif.");
    if (discount > subtotal) errs.push("Diskon tidak boleh lebih besar dari Subtotal.");
    if (paymentType === "DP" && effectiveAmountPaid > total) {
      errs.push("Jumlah dibayar tidak boleh lebih besar dari Total.");
    }
    if (paymentType === "DP" && effectiveAmountPaid <= 0) {
      errs.push("Jumlah dibayar harus lebih dari 0.");
    }
    if (paymentType === "Full Payment" && previousDP > total) {
      errs.push("DP Terbayar tidak boleh lebih besar dari Total.");
    }

    return errs;
  }, [clientName, date, resolvedItems, items, priceList, discount, subtotal, effectiveAmountPaid, paymentType, total]);

  const handleGenerate = () => {
    const validationErrors = validate();
    setErrors(validationErrors);
    if (validationErrors.length > 0) return;

    const invNumber = generateInvoiceNumber();
    const rcpNumber = generateReceiptNumber(invNumber);

    const data: InvoiceData = {
      invoiceNumber: invNumber,
      receiptNumber: rcpNumber,
      clientName: clientName.trim(),
      date,
      paymentType,
      items: resolvedItems,
      discount,
      amountPaid: paid,
      previousDP: paymentType === "Full Payment" ? previousDP : undefined,
      subtotal,
      total,
      remaining,
      note: note.trim(),
    };

    setInvoiceData(data);
    setGenerated(true);
  };

  const invFileName = invoiceData
    ? generateFileName("INV", invoiceData.paymentType, invoiceData.clientName, invoiceData.date) + ".pdf"
    : "Invoice.pdf";
  const rcpFileName = invoiceData
    ? generateFileName("RCP", invoiceData.paymentType, invoiceData.clientName, invoiceData.date) + ".pdf"
    : "Receipt.pdf";

  const downloadInvoice = () => { if (invoiceData) generateInvoicePDF(invoiceData); };
  const downloadReceipt = () => { if (invoiceData) generateReceiptPDF(invoiceData); };
  const downloadBoth = () => {
    if (invoiceData) {
      generateInvoicePDF(invoiceData);
      setTimeout(() => generateReceiptPDF(invoiceData), 600);
    }
  };

  const resetInputFormState = () => {
    setClientName("");
    setDate(getTodayDate());
    setPaymentType("DP");
    setItems([{ name: "", qty: 1 }]);
    setDiscountStr("");
    setAmountPaidStr("");
    setPreviousDPStr("");
    setNote("");
    setErrors([]);
  };

  const clearAllData = () => {
    if (!confirm("Hapus semua data pengisian yang sudah dimasukkan?")) return;
    resetInputFormState();
    setGenerated(false);
    setInvoiceData(null);
    setShowPriceManager(false);
  };

  const resetForm = () => {
    setGenerated(false);
    setInvoiceData(null);
    setGeneratedType(null);
    resetInputFormState();
  };

  const inputCls =
    "w-full px-4 py-3 min-h-[44px] border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all bg-white hover:border-gold-300 active:border-gold-400";

  const dateInputCls =
    `${inputCls} block min-w-0 max-w-full px-3 pr-2 text-[15px] leading-tight [appearance:none] [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:p-0`;

  return (
    <div className="min-h-dvh bg-white">
      {/* Header - Logo only */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gold-200" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center gap-3">
          <img src={logoImg} alt="Arah Pulang" className="h-10 sm:h-12 w-auto" />
          <button
            onClick={() => setShowPriceManager(!showPriceManager)}
            className={`min-w-[44px] min-h-[44px] p-2.5 rounded-xl transition-colors border-2 ${showPriceManager ? "bg-gold-100 border-gold-400 text-gold-700" : "border-gold-200 text-gold-500 hover:bg-gold-50 active:bg-gold-100 hover:border-gold-300"}`}
            title="Kelola Daftar Harga"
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
            <p className="text-gold-500 text-base sm:text-lg font-medium mt-1">Invoice & Receipt</p>
          </div>
        )}

        {/* Price List Manager */}
        {showPriceManager && !generated && (
          <section className="bg-white rounded-xl shadow-sm border border-gold-200 p-5 sm:p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-1 flex items-center gap-2">
              <svg className="w-5 h-5 text-gold-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              Kelola Daftar Harga Paket
            </h2>
            <p className="text-sm text-slate-500 mb-4">Tambah, ubah, atau hapus paket dan harga. Perubahan disimpan otomatis.</p>
            <PriceListManager priceList={priceList} onUpdate={handlePriceListUpdate} onReset={handlePriceListReset} />
          </section>
        )}

        {!generated ? (
          <div className="space-y-6">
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
                <span className="w-7 h-7 bg-gold-500 text-white rounded-lg flex items-center justify-center text-xs font-bold">1</span>
                Informasi Client
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Client</label>
                  <input 
                    type="text" 
                    value={clientName} 
                    onChange={(e) => setClientName(e.target.value.toUpperCase())}
                    placeholder="Masukkan nama client" 
                    className={`${inputCls} uppercase`} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Tanggal</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={dateInputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Jenis Pembayaran</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentType("DP")}
                      className={`min-h-[44px] py-3 px-4 rounded-xl border-2 font-semibold text-sm transition-all ${
                        paymentType === "DP"
                          ? "border-gold-500 bg-gold-50 text-gold-700 shadow-sm shadow-gold-200"
                          : "border-gold-200 bg-white text-slate-500 hover:border-gold-300 hover:bg-gold-50 active:bg-gold-100"
                      }`}
                    >
                      DP (Down Payment)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentType("Full Payment")}
                      className={`min-h-[44px] py-3 px-4 rounded-xl border-2 font-semibold text-sm transition-all ${
                        paymentType === "Full Payment"
                          ? "border-gold-500 bg-gold-50 text-gold-700 shadow-sm shadow-gold-200"
                          : "border-gold-200 bg-white text-slate-500 hover:border-gold-300 hover:bg-gold-50 active:bg-gold-100"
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
                <span className="w-7 h-7 bg-gold-500 text-white rounded-lg flex items-center justify-center text-xs font-bold">2</span>
                Daftar Item
              </h2>

              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={index} className="bg-gold-50/50 border border-gold-100 rounded-xl p-4 space-y-3">
                    {/* Paket selector */}
                    <div>
                      <label className="block text-xs font-semibold text-gold-700 mb-1.5 uppercase tracking-wide">Paket / Add-on</label>
                      <SelectField
                        value={item.name}
                        onChange={(e) => updateItem(index, "name", e.target.value)}
                      >
                        <option value="">-- Pilih Item --</option>
                        {priceList.map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name} — {formatRupiah(p.price)}
                          </option>
                        ))}
                      </SelectField>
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
                className="mt-4 w-full min-h-[44px] py-2.5 text-sm text-gold-600 hover:text-gold-700 hover:bg-gold-50 active:bg-gold-100 font-semibold flex items-center justify-center gap-1.5 transition-colors border-2 border-dashed border-gold-300 rounded-xl"
              >
                <span className="text-lg leading-none">+</span> Tambah Item
              </button>
            </section>

            {/* Payment */}
            <section className="bg-white rounded-2xl shadow-sm border border-gold-200 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-7 h-7 bg-gold-500 text-white rounded-lg flex items-center justify-center text-xs font-bold">3</span>
                Pembayaran
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Diskon (Rp)</label>
                  <NumInput value={formatRupiahInput(discountStr)} onChange={(val) => setDiscountStr(val.replace(/\D/g, ""))} min={0} placeholder="0" className={inputCls} />
                </div>
                {paymentType === "DP" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Jumlah Terbayar</label>
                    <NumInput
                      value={formatRupiahInput(amountPaidStr)}
                      onChange={(val) => setAmountPaidStr(val.replace(/\D/g, ""))}
                      min={0}
                      placeholder={`0`}
                      className={inputCls}
                    />
                    <p className="text-xs text-gold-500 mt-1.5 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Wajib diisi untuk membuat Receipt
                    </p>
                  </div>
                )}
                {paymentType === "Full Payment" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      DP Terbayar
                    </label>
                    <NumInput
                      value={formatRupiahInput(previousDPStr)}
                      onChange={(val) => setPreviousDPStr(val.replace(/\D/g, ""))}
                      min={0}
                      placeholder={`Auto 50%: ${formatRupiah(Math.floor(total / 2))}`}
                      className={inputCls}
                    />
                  </div>
                )}
              </div>

              {/* Note Field */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Catatan (Opsional)</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 min-h-[96px] border-2 border-gold-200 rounded-xl text-[16px] sm:text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-500 outline-none transition-all bg-white hover:border-gold-300 active:border-gold-400 resize-none"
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
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Diskon</span>
                  <span className="text-red-500 font-medium">- {formatRupiah(discount)}</span>
                </div>
                <div className="border-t border-gold-300 pt-3 flex justify-between text-base">
                  <span className="font-bold text-slate-800">Total</span>
                  <span className="font-bold text-gold-700 text-lg">
                    {formatRupiah(total)}
                  </span>
                </div>
                {paymentType === "DP" && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">DP Otomatis (50%)</span>
                    <span className="text-gold-600 font-medium">{formatRupiah(dpAuto)}</span>
                  </div>
                )}
                {paymentType === "Full Payment" && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">DP Terbayar</span>
                    <span className="text-gold-600 font-medium">- {formatRupiah(previousDP)}</span>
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
            <div className="space-y-3">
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
                  className="w-full min-h-[44px] py-3 border-2 border-red-200 text-red-600 hover:bg-red-50 active:bg-red-100 font-semibold rounded-xl transition-colors"
                >
                  Hapus Semua Data
                </button>
                <button
                  onClick={() => {
                    const errs: string[] = [];
                    if (!clientName.trim()) errs.push("Nama client wajib diisi.");
                    if (!date) errs.push("Tanggal wajib diisi.");
                    if (resolvedItems.length === 0) errs.push("Minimal 1 item harus dipilih.");
                    if (discount < 0) errs.push("Diskon tidak boleh negatif.");
                    if (discount > subtotal) errs.push("Diskon tidak boleh lebih besar dari Subtotal.");
                    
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
                      amountPaid: 0,
                      previousDP: paymentType === "Full Payment" ? previousDP : undefined,
                      subtotal,
                      total,
                      remaining: invoiceRemaining,
                      note: note.trim(),
                    };

                    setInvoiceData(data);
                    setGenerated(true);
                    setGeneratedType("invoice");
                  }}
                  className="w-full min-h-[44px] py-4 bg-gold-600 hover:bg-gold-700 active:bg-gold-800 text-white font-bold rounded-xl text-base transition-colors shadow-lg shadow-gold-500/20"
                >
                  Generate Invoice
                </button>
                <button
                  onClick={() => {
                    const errs: string[] = [];
                    if (!clientName.trim()) errs.push("Nama client wajib diisi.");
                    if (!date) errs.push("Tanggal wajib diisi.");
                    if (resolvedItems.length === 0) errs.push("Minimal 1 item harus dipilih.");
                    if (discount < 0) errs.push("Diskon tidak boleh negatif.");
                    if (discount > subtotal) errs.push("Diskon tidak boleh lebih besar dari Subtotal.");
                    
                    // For DP: validate Amount Paid required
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
              <p className="text-gold-600 text-sm">Invoice dan Receipt siap diunduh</p>
            </div>

            {/* Invoice Preview - Show only if Invoice was generated */}
            {invoiceData && (generatedType === "invoice" || generatedType === "both") && (
              <div className="bg-white rounded-xl shadow-sm border border-gold-200 overflow-hidden">
                <div className="bg-gradient-to-r from-gold-600 to-gold-500 text-white px-5 sm:px-6 py-4">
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
                    <div><span className="text-slate-500">Tanggal:</span> <span className="font-medium text-slate-800">{invoiceData.date}</span></div>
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
                    <div className="flex justify-between"><span className="text-slate-500">Diskon</span><span className="text-red-500">- {formatRupiah(invoiceData.discount)}</span></div>
                    <div className="border-t border-gold-200 pt-2 flex justify-between font-bold text-base">
                      <span className="text-slate-800">Total</span>
                      <span className="text-gold-700">{formatRupiah(invoiceData.total)}</span>
                    </div>
                    {invoiceData.paymentType === "Full Payment" && invoiceData.previousDP !== undefined ? (
                      <>
                        <div className="flex justify-between"><span className="text-slate-500">DP Terbayar</span><span className="text-green-600 font-medium">- {formatRupiah(invoiceData.previousDP)}</span></div>
                        <div className="border-t border-gold-200 pt-2 flex justify-between font-bold">
                          <span className="text-slate-800">Sisa Bayar (Pelunasan)</span>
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
                <div className="bg-gradient-to-r from-gold-700 to-gold-600 text-white px-5 sm:px-6 py-4">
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
                    {invoiceData.paymentType === "Full Payment" && invoiceData.previousDP !== undefined ? (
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

            {/* Download Buttons - Show based on what was generated */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(generatedType === "invoice" || generatedType === "both") && (
                <button onClick={downloadInvoice} className="flex items-center justify-center gap-2 py-3 bg-gold-600 hover:bg-gold-700 text-white font-semibold rounded-xl transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Invoice.pdf
                </button>
              )}
              {(generatedType === "receipt" || generatedType === "both") && (
                <button onClick={downloadReceipt} className="flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors">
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

            <button onClick={resetForm} className="w-full py-3 border-2 border-gold-300 hover:border-gold-400 text-gold-700 font-semibold rounded-xl transition-colors">
              Buat Dokumen Baru
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
