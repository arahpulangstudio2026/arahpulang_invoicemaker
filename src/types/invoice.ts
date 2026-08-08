export interface PriceItem {
  name: string;
  price: number;
}

export interface InvoiceItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export type PaymentType = "DP" | "Full Payment";

export interface InvoiceData {
  invoiceNumber: string;
  receiptNumber: string;
  clientName: string;
  date: string;
  paymentType: PaymentType;
  items: InvoiceItem[];
  discount: number;
  amountPaid: number;
  previousDP?: number;
  subtotal: number;
  total: number;
  remaining: number;
  note: string;
}

export const DEFAULT_PRICE_LIST: PriceItem[] = [
  { name: "Single Mecca", price: 2300000 },
  { name: "Couple Mecca", price: 2400000 },
  { name: "Family Mecca", price: 2900000 },
  { name: "Big Family Mecca", price: 3200000 },
  { name: "Single Madina", price: 2300000 },
  { name: "Couple Madina", price: 2400000 },
  { name: "Family Madina", price: 2900000 },
  { name: "Big Family Madina", price: 3250000 },
  { name: "Add Video", price: 300000 },
  { name: "Storyboard", price: 100000 },
  { name: "Photo 20", price: 100000 },
  { name: "Add 30 Foto Edit", price: 250000 },
  { name: "Add 50 Foto Edit", price: 350000 },
];

const STORAGE_KEY = "invoice_price_list";

export function loadPriceList(): PriceItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return [...DEFAULT_PRICE_LIST];
}

export function savePriceList(list: PriceItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function resetPriceList(): PriceItem[] {
  localStorage.removeItem(STORAGE_KEY);
  return [...DEFAULT_PRICE_LIST];
}

export function getPriceByName(name: string, priceList: PriceItem[]): number | undefined {
  const item = priceList.find(
    (p) => p.name.toLowerCase() === name.toLowerCase()
  );
  return item?.price;
}

export function formatRupiah(amount: number): string {
  return "Rp" + amount.toLocaleString("id-ID");
}

export function formatRupiahInput(value: string): string {
  const num = parseInt(value.replace(/\D/g, ""), 10);
  if (isNaN(num)) return "";
  return num.toLocaleString("id-ID");
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `INV-${y}${m}${d}-${rand}`;
}

export function generateReceiptNumber(invoiceNumber: string): string {
  return invoiceNumber.replace("INV-", "RCP-");
}

export function generateFileName(
  docType: "INV" | "RCP",
  paymentType: PaymentType,
  clientName: string,
  dateStr: string
): string {
  const payCode = paymentType === "Full Payment" ? "FP" : "DP";
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  const safeName = clientName.replace(/[^a-zA-Z0-9]/g, "");
  return `${docType}${payCode}-${safeName}-${dd}${mm}${yy}`;
}
