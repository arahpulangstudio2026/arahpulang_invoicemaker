import jsPDF from "jspdf";
import { InvoiceData, formatRupiah, generateFileName } from "../types/invoice";
import { LOGO_BASE64 } from "./logoData";

type RGB = [number, number, number];

type DocumentTheme = {
  primary: RGB;
  soft: RGB;
  border: RGB;
  muted: RGB;
  title: string;
  footerText: string;
};

const COLORS = {
  dark: [30, 41, 59] as RGB,
  medium: [100, 116, 139] as RGB,
  light: [226, 232, 240] as RGB,
  white: [255, 255, 255] as RGB,
  danger: [220, 53, 69] as RGB,
  success: [22, 163, 74] as RGB,
  gold: [197, 165, 90] as RGB,
  goldSoft: [255, 250, 241] as RGB,
  emerald: [16, 185, 129] as RGB,
  emeraldSoft: [236, 253, 245] as RGB,
};

const INVOICE_THEME: DocumentTheme = {
  primary: COLORS.gold,
  soft: COLORS.goldSoft,
  border: [229, 214, 174],
  muted: [146, 121, 58],
  title: "INVOICE",
  footerText: "Dokumen ini dibuat secara otomatis dan sah tanpa tanda tangan.",
};

const RECEIPT_THEME: DocumentTheme = {
  primary: COLORS.emerald,
  soft: COLORS.emeraldSoft,
  border: [167, 243, 208],
  muted: [5, 120, 87],
  title: "RECEIPT",
  footerText: "Dokumen ini adalah bukti pembayaran yang sah.",
};

const BANK_INFO = {
  bankName: "BNI",
  accountNumber: "2098478660",
  accountName: "Dzikri Alif Aulia",
};

const PAGE = {
  width: 210,
  height: 297,
  marginX: 16,
  marginY: 12,
};

function setText(doc: jsPDF, size: number, style: "normal" | "bold" | "italic", color: RGB) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function drawLine(doc: jsPDF, x1: number, y: number, x2: number, color: RGB, width = 0.4) {
  doc.setDrawColor(...color);
  doc.setLineWidth(width);
  doc.line(x1, y, x2, y);
}

function drawRect(doc: jsPDF, x: number, y: number, w: number, h: number, color: RGB) {
  doc.setFillColor(...color);
  doc.rect(x, y, w, h, "F");
}

function addLogo(doc: jsPDF, x: number, y: number, maxWidth: number, maxHeight: number) {
  try {
    const properties = doc.getImageProperties(LOGO_BASE64);
    const ratio = properties.width / properties.height;

    let width = maxWidth;
    let height = width / ratio;

    if (height > maxHeight) {
      height = maxHeight;
      width = height * ratio;
    }

    doc.addImage(LOGO_BASE64, "PNG", x, y, width, height);
    return { width, height };
  } catch {
    return { width: 0, height: 0 };
  }
}

function drawDocumentHeader(
  doc: jsPDF,
  theme: DocumentTheme,
  
  badgeText: string
) {
  const contentW = PAGE.width - PAGE.marginX * 2;

  drawRect(doc, 0, 0, PAGE.width, 36, theme.soft);
  drawRect(doc, 0, 34, PAGE.width, 2, theme.primary);

  addLogo(doc, PAGE.marginX, 8, 62, 14);

  setText(doc, 28, "bold", theme.primary);
  doc.text(theme.title, PAGE.width - PAGE.marginX, 17, { align: "right" });

  const badgeWidth = Math.max(22, doc.getTextWidth(badgeText) + 10);
  drawRect(doc, PAGE.width - PAGE.marginX - badgeWidth, 26, badgeWidth, 7, theme.primary);
  setText(doc, 8, "bold", COLORS.white);
  doc.text(badgeText, PAGE.width - PAGE.marginX - 3.5, 30.8, { align: "right" });

  drawLine(doc, PAGE.marginX, 40, PAGE.marginX + contentW, theme.border, 0.8);

  return 48;
}

function drawClientInfoBlock(
  doc: jsPDF,
  labelLeft: string,
  clientName: string,
  date: string,
  theme: DocumentTheme,
  startY: number
) {
  setText(doc, 9, "normal", COLORS.medium);
  doc.text(labelLeft, PAGE.marginX, startY);
  doc.text("Tanggal", PAGE.width - PAGE.marginX - 42, startY);

  setText(doc, 13, "bold", COLORS.dark);
  doc.text(clientName, PAGE.marginX, startY + 7);

  setText(doc, 11, "normal", COLORS.dark);
  doc.text(date, PAGE.width - PAGE.marginX - 42, startY + 7);

  drawLine(doc, PAGE.marginX, startY + 12, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return startY + 18;
}

function drawInvoiceItemsTable(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const contentW = PAGE.width - PAGE.marginX * 2;
  let y = startY;

  drawRect(doc, PAGE.marginX, y, contentW, 10, theme.primary);
  setText(doc, 9, "bold", COLORS.white);
  doc.text("No", PAGE.marginX + 4, y + 6.4);
  doc.text("Item", PAGE.marginX + 16, y + 6.4);
  doc.text("Qty", PAGE.marginX + 98, y + 6.4);
  doc.text("Harga", PAGE.marginX + 113, y + 6.4);
  doc.text("Subtotal", PAGE.width - PAGE.marginX - 4, y + 6.4, { align: "right" });

  y += 10;

  data.items.forEach((item, index) => {
    if (index % 2 === 0) {
      drawRect(doc, PAGE.marginX, y, contentW, 8.7, theme.soft);
    }

    setText(doc, 9.5, "normal", COLORS.dark);
    doc.text(String(index + 1), PAGE.marginX + 4, y + 5.8);
    doc.text(item.name, PAGE.marginX + 16, y + 5.8);
    doc.text(String(item.qty), PAGE.marginX + 100, y + 5.8);
    doc.text(formatRupiah(item.price), PAGE.marginX + 113, y + 5.8);
    doc.text(formatRupiah(item.subtotal), PAGE.width - PAGE.marginX - 4, y + 5.8, { align: "right" });

    y += 8.7;
  });

  drawLine(doc, PAGE.marginX, y + 1.5, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return y + 8;
}

function drawSummaryCard(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const cardW = 84;
  const x = PAGE.width - PAGE.marginX - cardW;
  const valueX = PAGE.width - PAGE.marginX - 4;
  let y = startY;

  const isFullPayment = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const cardH = isFullPayment ? 48 : 45;
  drawRect(doc, x, y - 4.5, cardW, cardH, theme.soft);

  setText(doc, 10, "normal", COLORS.medium);
  doc.text("Subtotal", x + 4, y);
  setText(doc, 10, "bold", COLORS.dark);
  doc.text(formatRupiah(data.subtotal), valueX, y, { align: "right" });

  y += 7;
  setText(doc, 10, "normal", COLORS.medium);
  doc.text("Diskon", x + 4, y);
  setText(doc, 10, "bold", COLORS.danger);
  doc.text(`- ${formatRupiah(data.discount)}`, valueX, y, { align: "right" });

  y += 6;
  drawLine(doc, x + 4, y, PAGE.width - PAGE.marginX - 4, theme.border, 0.7);

  y += 6;
  setText(doc, 11, "bold", theme.muted);
  doc.text("TOTAL", x + 4, y);
  setText(doc, 14, "bold", theme.primary);
  doc.text(formatRupiah(data.total), valueX, y, { align: "right" });

  if (isFullPayment) {
    y += 8;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("DP Terbayar", x + 4, y);
    setText(doc, 10.5, "bold", COLORS.success);
    doc.text(`- ${formatRupiah(data.previousDP!)}`, valueX, y, { align: "right" });

    y += 7;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("Sisa Bayar (Pelunasan)", x + 4, y);
    setText(doc, 10.5, "bold", COLORS.danger);
    doc.text(formatRupiah(data.remaining), valueX, y, { align: "right" });
  } else {
    y += 8;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("Jumlah Terbayar", x + 4, y);
    setText(doc, 10.5, "bold", COLORS.success);
    doc.text(formatRupiah(data.amountPaid), valueX, y, { align: "right" });

    y += 7;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("Sisa", x + 4, y);
    setText(doc, 10.5, "bold", data.remaining > 0 ? COLORS.danger : COLORS.success);
    doc.text(formatRupiah(data.remaining), valueX, y, { align: "right" });
  }

  return startY + (isFullPayment ? 51 : 48);
}

function drawReceiptHighlight(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const boxW = PAGE.width - PAGE.marginX * 2;
  let y = startY;

  const isFullPayment = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const boxH = isFullPayment ? 50 : 38;
  drawRect(doc, PAGE.marginX, y - 4.5, boxW, boxH, theme.soft);

  const leftX = PAGE.marginX + 7;
  const rightX = PAGE.width - PAGE.marginX - 7;

  setText(doc, 11, "normal", COLORS.medium);
  doc.text("Total Transaksi", leftX, y + 3);
  setText(doc, 12, "bold", COLORS.dark);
  doc.text(formatRupiah(data.total), rightX, y + 3, { align: "right" });

  y += 9;
  drawLine(doc, leftX, y, rightX, theme.border, 0.6);

  if (isFullPayment) {
    y += 7;
    setText(doc, 11, "normal", COLORS.medium);
    doc.text("DP Terbayar", leftX, y);
    setText(doc, 12, "bold", theme.primary);
    doc.text(`- ${formatRupiah(data.previousDP!)}`, rightX, y, { align: "right" });

    y += 9;
    drawLine(doc, leftX, y, rightX, theme.border, 0.6);

    y += 7;
    setText(doc, 11, "normal", COLORS.medium);
    doc.text("Pelunasan", leftX, y);
    setText(doc, 12, "bold", theme.primary);
    doc.text(formatRupiah(data.amountPaid), rightX, y, { align: "right" });

    y += 9;
    drawLine(doc, leftX, y, rightX, theme.border, 0.6);

    y += 7;
    setText(doc, 11, "normal", COLORS.medium);
    doc.text("Sisa Pembayaran", leftX, y);
    setText(doc, 12, "bold", theme.primary);
    doc.text(formatRupiah(data.remaining), rightX, y, { align: "right" });

    y += 8;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("Status", leftX, y);
    setText(doc, 10.5, "bold", theme.primary);
    doc.text("Lunas", rightX, y, { align: "right" });
  } else {
    y += 7;
    setText(doc, 11, "normal", COLORS.medium);
    doc.text("Jumlah Terbayar", leftX, y);
    setText(doc, 12, "bold", theme.primary);
    doc.text(formatRupiah(data.amountPaid), rightX, y, { align: "right" });

    y += 9;
    drawLine(doc, leftX, y, rightX, theme.border, 0.6);

    y += 7;
    setText(doc, 11, "normal", COLORS.medium);
    doc.text("Sisa Pembayaran", leftX, y);
    setText(doc, 12, "bold", data.remaining > 0 ? COLORS.danger : theme.primary);
    doc.text(formatRupiah(data.remaining), rightX, y, { align: "right" });

    y += 8;
    setText(doc, 10, "normal", COLORS.medium);
    doc.text("Status", leftX, y);
    setText(doc, 10.5, "bold", theme.primary);
    doc.text(data.remaining > 0 ? "Sebagian Dibayar (DP)" : "Lunas", rightX, y, { align: "right" });
  }

  return startY + (isFullPayment ? 54 : 42);
}

function drawSimpleItemsList(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const contentW = PAGE.width - PAGE.marginX * 2;
  let y = startY;

  setText(doc, 10.5, "bold", theme.primary);
  doc.text("Rincian Item", PAGE.marginX, y);

  y += 4;
  drawRect(doc, PAGE.marginX, y, contentW, 9, theme.primary);
  setText(doc, 9, "bold", COLORS.white);
  doc.text("Item", PAGE.marginX + 4, y + 5.8);
  doc.text("Qty", PAGE.marginX + 100, y + 5.8);
  doc.text("Subtotal", PAGE.width - PAGE.marginX - 4, y + 5.8, { align: "right" });

  y += 9;

  data.items.forEach((item, index) => {
    if (index % 2 === 0) {
      drawRect(doc, PAGE.marginX, y, contentW, 8, theme.soft);
    }

    setText(doc, 9.5, "normal", COLORS.dark);
    doc.text(item.name, PAGE.marginX + 4, y + 5.4);
    doc.text(String(item.qty), PAGE.marginX + 102, y + 5.4);
    doc.text(formatRupiah(item.subtotal), PAGE.width - PAGE.marginX - 4, y + 5.4, { align: "right" });

    y += 8;
  });

  drawLine(doc, PAGE.marginX, y + 1.5, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return y + 7;
}

function drawPaymentAndNote(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  let y = startY;

  setText(doc, 10.5, "bold", theme.primary);
  doc.text("Informasi Pembayaran", PAGE.marginX, y);

  y += 6;
  setText(doc, 10, "normal", COLORS.dark);
  doc.text(`Bank: ${BANK_INFO.bankName}`, PAGE.marginX, y);
  y += 5;
  doc.text(`No. Rekening: ${BANK_INFO.accountNumber}`, PAGE.marginX, y);
  y += 5;
  doc.text(`A.N: ${BANK_INFO.accountName}`, PAGE.marginX, y);

  if (data.note) {
    y += 8;
    drawLine(doc, PAGE.marginX, y, PAGE.width - PAGE.marginX, theme.border, 0.6);
    y += 6;

    setText(doc, 10.5, "bold", theme.primary);
    doc.text("Catatan", PAGE.marginX, y);

    y += 5;
    setText(doc, 9.5, "normal", COLORS.medium);
    const maxWidth = PAGE.width - PAGE.marginX * 2;
    const lines = doc.splitTextToSize(data.note, maxWidth);

    lines.slice(0, 6).forEach((line: string) => {
      if (y <= PAGE.height - 26) {
        doc.text(line, PAGE.marginX, y);
        y += 4.6;
      }
    });
  }

  return y;
}

function drawFooter(doc: jsPDF, theme: DocumentTheme) {
  const y = PAGE.height - PAGE.marginY - 8;

  drawRect(doc, 0, y - 3, PAGE.width, 1, theme.primary);

  setText(doc, 8, "italic", COLORS.medium);
  doc.text(theme.footerText, PAGE.width / 2, y + 2, { align: "center" });

  setText(doc, 7.5, "normal", theme.muted);
  doc.text("Arah Pulang — Videography & Photography Umroh", PAGE.width / 2, y + 6, {
    align: "center",
  });
}

export function generateInvoicePDF(data: InvoiceData): void {
  const doc = new jsPDF("p", "mm", "a4");

  // Title: "DP INVOICE" or "FULL PAYMENT INVOICE"
  const badge = data.paymentType === "Full Payment" ? "Full Payment Invoice" : "DP Invoice";
  
  let y = drawDocumentHeader(doc, INVOICE_THEME, badge);
  y = drawClientInfoBlock(doc, "Tagihan Untuk", data.clientName, data.date, INVOICE_THEME, y);
  y = drawInvoiceItemsTable(doc, data, INVOICE_THEME, y);
  y = drawSummaryCard(doc, data, INVOICE_THEME, y);
  drawPaymentAndNote(doc, data, INVOICE_THEME, y + 2);
  drawFooter(doc, INVOICE_THEME);

  const filename = generateFileName("INV", data.paymentType, data.clientName, data.date) + ".pdf";
  doc.save(filename);
}

export function generateReceiptPDF(data: InvoiceData): void {
  const doc = new jsPDF("p", "mm", "a4");

  // Title: "DP RECEIPT" or "FULL PAYMENT RECEIPT" or "LUNAS RECEIPT"
  const badge = data.remaining > 0 ? "DP Receipt" : "Lunas Receipt";

  let y = drawDocumentHeader(doc, RECEIPT_THEME, badge);
  y = drawClientInfoBlock(doc, "Diterima Dari", data.clientName, data.date, RECEIPT_THEME, y);
  y = drawReceiptHighlight(doc, data, RECEIPT_THEME, y);
  y = drawSimpleItemsList(doc, data, RECEIPT_THEME, y + 3);
  drawPaymentAndNote(doc, data, RECEIPT_THEME, y + 2);
  drawFooter(doc, RECEIPT_THEME);

  const filename = generateFileName("RCP", data.paymentType, data.clientName, data.date) + ".pdf";
  doc.save(filename);
}
