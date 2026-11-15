import jsPDF from "jspdf";
import { InvoiceData, formatRupiah, formatTanggal, generateFileName } from "../types/invoice";
import { LOGO_BASE64 } from "./logoData";
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_SUBTITLE, TERMS_TITLE } from "./termsContent";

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

/** Batas bawah area isi (di atas garis footer) */
const CONTENT_BOTTOM = PAGE.height - PAGE.marginY - 8 - 8;
/** Posisi awal isi di halaman lanjutan */
const CONTINUE_TOP = 26;

/**
 * Kalau sisa ruang di halaman tidak cukup untuk `needed` mm,
 * buat halaman baru dan kembalikan posisi awal isi di halaman itu.
 */
function ensureSpace(doc: jsPDF, y: number, needed: number, theme: DocumentTheme, label: string): number {
  if (y + needed <= CONTENT_BOTTOM) return y;
  doc.addPage();
  drawRect(doc, 0, 0, PAGE.width, 2, theme.primary);
  setText(doc, 9, "bold", theme.muted);
  doc.text(label, PAGE.marginX, 13);
  drawLine(doc, PAGE.marginX, 17, PAGE.width - PAGE.marginX, theme.border, 0.6);
  return CONTINUE_TOP;
}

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
  doc.text(formatTanggal(date), PAGE.width - PAGE.marginX - 42, startY + 7);

  drawLine(doc, PAGE.marginX, startY + 12, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return startY + 18;
}

function drawInvoiceItemsTable(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const contentW = PAGE.width - PAGE.marginX * 2;
  const label = `${theme.title} (lanjutan)`;

  const drawHeader = (y: number) => {
    drawRect(doc, PAGE.marginX, y, contentW, 10, theme.primary);
    setText(doc, 9, "bold", COLORS.white);
    doc.text("No", PAGE.marginX + 4, y + 6.4);
    doc.text("Item", PAGE.marginX + 16, y + 6.4);
    doc.text("Qty", PAGE.marginX + 98, y + 6.4);
    doc.text("Harga", PAGE.marginX + 113, y + 6.4);
    doc.text("Subtotal", PAGE.width - PAGE.marginX - 4, y + 6.4, { align: "right" });
    return y + 10;
  };

  let y = ensureSpace(doc, startY, 20, theme, label);
  y = drawHeader(y);

  data.items.forEach((item, index) => {
    setText(doc, 9.5, "normal", COLORS.dark);
    const nameLines: string[] = doc.splitTextToSize(item.name, 78);
    const rowH = Math.max(8.7, nameLines.length * 4.4 + 4.3);

    const newY = ensureSpace(doc, y, rowH, theme, label);
    if (newY !== y) y = drawHeader(newY);

    if (index % 2 === 0) {
      drawRect(doc, PAGE.marginX, y, contentW, rowH, theme.soft);
    }

    setText(doc, 9.5, "normal", COLORS.dark);
    doc.text(String(index + 1), PAGE.marginX + 4, y + 5.8);
    doc.text(nameLines, PAGE.marginX + 16, y + 5.8);
    doc.text(String(item.qty), PAGE.marginX + 100, y + 5.8);
    doc.text(formatRupiah(item.price), PAGE.marginX + 113, y + 5.8);
    doc.text(formatRupiah(item.subtotal), PAGE.width - PAGE.marginX - 4, y + 5.8, { align: "right" });

    y += rowH;
  });

  drawLine(doc, PAGE.marginX, y + 1.5, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return y + 8;
}

function drawSummaryCard(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const cardW = 84;
  const x = PAGE.width - PAGE.marginX - cardW;
  const valueX = PAGE.width - PAGE.marginX - 4;

  const isFullPayment = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const hasPreviousDP = isFullPayment && (data.previousDP ?? 0) > 0;
  const cardH = 48;

  let y = ensureSpace(doc, startY, cardH, theme, `${theme.title} (lanjutan)`);
  const top = y;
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

  const row = (label: string, value: string, color: RGB) => {
    setText(doc, 10, "normal", COLORS.medium);
    doc.text(label, x + 4, y);
    setText(doc, 10.5, "bold", color);
    doc.text(value, valueX, y, { align: "right" });
  };

  if (isFullPayment && hasPreviousDP) {
    y += 8;
    row("DP Terbayar", `- ${formatRupiah(data.previousDP!)}`, COLORS.success);
    y += 7;
    row("Sisa Bayar (Pelunasan)", formatRupiah(data.remaining), COLORS.danger);
  } else if (isFullPayment) {
    // Full Payment tanpa DP: seluruh total dibayar sekaligus
    y += 8;
    row("Tanpa DP", "-", COLORS.medium);
    y += 7;
    row("Jumlah Harus Dibayar", formatRupiah(data.remaining), COLORS.danger);
  } else if (data.dpDue !== undefined) {
    // Invoice DP: tagihan DP 50% dan sisa setelah DP
    y += 8;
    row("DP yang harus dibayar (50%)", formatRupiah(data.dpDue), COLORS.success);
    y += 7;
    row("Sisa setelah DP", formatRupiah(data.remaining), COLORS.danger);
  } else {
    y += 8;
    row("Jumlah Terbayar", formatRupiah(data.amountPaid), COLORS.success);
    y += 7;
    row("Sisa", formatRupiah(data.remaining), data.remaining > 0 ? COLORS.danger : COLORS.success);
  }

  return top + cardH + 3;
}

function drawReceiptHighlight(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const boxW = PAGE.width - PAGE.marginX * 2;

  const isFullPayment = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const hasPreviousDP = isFullPayment && (data.previousDP ?? 0) > 0;
  const boxH = hasPreviousDP ? 64 : 48;

  let y = ensureSpace(doc, startY, boxH, theme, `${theme.title} (lanjutan)`);
  const top = y;
  drawRect(doc, PAGE.marginX, y - 4.5, boxW, boxH, theme.soft);

  const leftX = PAGE.marginX + 7;
  const rightX = PAGE.width - PAGE.marginX - 7;

  setText(doc, 11, "normal", COLORS.medium);
  doc.text("Total Transaksi", leftX, y + 3);
  setText(doc, 12, "bold", COLORS.dark);
  doc.text(formatRupiah(data.total), rightX, y + 3, { align: "right" });

  y += 9;
  drawLine(doc, leftX, y, rightX, theme.border, 0.6);

  if (hasPreviousDP) {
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

  return top + boxH + 2;
}

function drawSimpleItemsList(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const contentW = PAGE.width - PAGE.marginX * 2;
  const label = `${theme.title} (lanjutan)`;

  const drawHeader = (y: number) => {
    drawRect(doc, PAGE.marginX, y, contentW, 9, theme.primary);
    setText(doc, 9, "bold", COLORS.white);
    doc.text("Item", PAGE.marginX + 4, y + 5.8);
    doc.text("Qty", PAGE.marginX + 100, y + 5.8);
    doc.text("Subtotal", PAGE.width - PAGE.marginX - 4, y + 5.8, { align: "right" });
    return y + 9;
  };

  let y = ensureSpace(doc, startY, 25, theme, label);
  setText(doc, 10.5, "bold", theme.primary);
  doc.text("Rincian Item", PAGE.marginX, y);
  y = drawHeader(y + 4);

  data.items.forEach((item, index) => {
    setText(doc, 9.5, "normal", COLORS.dark);
    const nameLines: string[] = doc.splitTextToSize(item.name, 90);
    const rowH = Math.max(8, nameLines.length * 4.4 + 3.6);

    const newY = ensureSpace(doc, y, rowH, theme, label);
    if (newY !== y) y = drawHeader(newY);

    if (index % 2 === 0) {
      drawRect(doc, PAGE.marginX, y, contentW, rowH, theme.soft);
    }

    setText(doc, 9.5, "normal", COLORS.dark);
    doc.text(nameLines, PAGE.marginX + 4, y + 5.4);
    doc.text(String(item.qty), PAGE.marginX + 102, y + 5.4);
    doc.text(formatRupiah(item.subtotal), PAGE.width - PAGE.marginX - 4, y + 5.4, { align: "right" });

    y += rowH;
  });

  drawLine(doc, PAGE.marginX, y + 1.5, PAGE.width - PAGE.marginX, theme.border, 0.8);

  return y + 7;
}

function drawPaymentAndNote(doc: jsPDF, data: InvoiceData, theme: DocumentTheme, startY: number) {
  const label = `${theme.title} (lanjutan)`;
  let y = ensureSpace(doc, startY, 24, theme, label);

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
    // Judul "Catatan" + minimal 2 baris harus muat di halaman yang sama
    y = ensureSpace(doc, y, 22, theme, label);
    drawLine(doc, PAGE.marginX, y, PAGE.width - PAGE.marginX, theme.border, 0.6);
    y += 6;

    setText(doc, 10.5, "bold", theme.primary);
    doc.text("Catatan", PAGE.marginX, y);

    y += 5;
    const maxWidth = PAGE.width - PAGE.marginX * 2;
    setText(doc, 9.5, "normal", COLORS.medium);
    const lines: string[] = doc.splitTextToSize(data.note, maxWidth);

    // Semua baris dicetak; kalau halaman penuh, lanjut ke halaman berikutnya
    lines.forEach((line) => {
      const newY = ensureSpace(doc, y, 4.6, theme, label);
      if (newY !== y) {
        y = newY;
        setText(doc, 10.5, "bold", theme.primary);
        doc.text("Catatan (lanjutan)", PAGE.marginX, y);
        y += 5;
      }
      setText(doc, 9.5, "normal", COLORS.medium);
      doc.text(line, PAGE.marginX, y);
      y += 4.6;
    });
  }

  return y;
}

/** Halaman Terms & Conditions (dicetak di belakang Receipt DP) */
function drawTermsPages(doc: jsPDF) {
  const theme = INVOICE_THEME; // warna emas
  const left = PAGE.marginX + 2;
  const right = PAGE.width - PAGE.marginX - 2;
  const width = right - left;
  const lineH = 4.6;
  const label = "TERMS & CONDITIONS (lanjutan)";

  doc.addPage();
  drawRect(doc, 0, 0, PAGE.width, 2, theme.primary);
  let y = 22;

  doc.setFont("times", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...theme.primary);
  doc.text(TERMS_TITLE, PAGE.width / 2, y, { align: "center" });

  y += 12;
  doc.setFontSize(11.5);
  doc.setTextColor(...theme.muted);
  doc.text(TERMS_SUBTITLE, left, y);

  const writeLines = (text: string, x: number, w: number, style: "normal" | "bold", size: number, color: RGB) => {
    doc.setFont("times", style);
    doc.setFontSize(size);
    const lines: string[] = doc.splitTextToSize(text, w);
    lines.forEach((line) => {
      const newY = ensureSpace(doc, y, lineH, theme, label);
      if (newY !== y) y = newY + 2;
      doc.setFont("times", style);
      doc.setFontSize(size);
      doc.setTextColor(...color);
      doc.text(line, x, y);
      y += lineH;
    });
  };

  y += 7;
  writeLines(TERMS_INTRO, left, width, "normal", 10.5, COLORS.dark);
  y += 2;
  drawLine(doc, left, y, right, theme.border, 0.7);

  TERMS_SECTIONS.forEach((section) => {
    y += 8;
    // Judul pasal tidak boleh sendirian di bawah halaman
    const newY = ensureSpace(doc, y, 16, theme, label);
    if (newY !== y) y = newY + 4;
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...theme.muted);
    doc.text(section.title, left, y);
    y += 7;

    if (section.intro) {
      writeLines(section.intro, left + 4, width - 4, "normal", 10.5, COLORS.dark);
      y += 1;
    }

    section.items?.forEach((item, i) => {
      const startY = ensureSpace(doc, y, lineH, theme, label);
      if (startY !== y) y = startY + 2;
      doc.setFont("times", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(...COLORS.dark);
      doc.text(`${i + 1}.`, left + 4, y);
      writeLines(item.text, left + 10, width - 10, "normal", 10.5, COLORS.dark);

      item.sub?.forEach((sub) => {
        const subY = ensureSpace(doc, y, lineH, theme, label);
        if (subY !== y) y = subY + 2;
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(...theme.primary);
        doc.text("\u2022", left + 15, y);
        writeLines(sub, left + 19, width - 19, "normal", 10.5, COLORS.dark);
      });

      if (item.after) {
        writeLines(item.after, left + 10, width - 10, "normal", 10.5, COLORS.dark);
      }
      y += 0.8;
    });

    section.bullets?.forEach((b) => {
      const bY = ensureSpace(doc, y, lineH, theme, label);
      if (bY !== y) y = bY + 2;
      doc.setFont("times", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(...theme.primary);
      doc.text("\u2022", left + 8, y);
      writeLines(b, left + 12, width - 12, "normal", 10.5, COLORS.dark);
    });

    y += 2;
    drawLine(doc, left, y, right, theme.border, 0.5);
  });
}

function drawFooter(doc: jsPDF, theme: DocumentTheme) {
  const y = PAGE.height - PAGE.marginY - 8;
  const pageCount = doc.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);

    drawRect(doc, 0, y - 3, PAGE.width, 1, theme.primary);

    setText(doc, 8, "italic", COLORS.medium);
    doc.text(theme.footerText, PAGE.width / 2, y + 2, { align: "center" });

    setText(doc, 7.5, "normal", theme.muted);
    doc.text("Arah Pulang — Videography & Photography Umroh", PAGE.width / 2, y + 6, {
      align: "center",
    });

    if (pageCount > 1) {
      setText(doc, 7.5, "normal", COLORS.medium);
      doc.text(`Halaman ${page} dari ${pageCount}`, PAGE.width - PAGE.marginX, y + 6, { align: "right" });
    }
  }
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

  // Terms & Conditions hanya untuk Receipt DP
  if (data.paymentType === "DP") {
    drawTermsPages(doc);
  }

  drawFooter(doc, RECEIPT_THEME);

  const filename = generateFileName("RCP", data.paymentType, data.clientName, data.date) + ".pdf";
  doc.save(filename);
}
