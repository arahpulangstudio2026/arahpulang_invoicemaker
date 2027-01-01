import jsPDF from "jspdf";
import { InvoiceData, formatRupiah, formatTanggal, generateFileName, rincianDiskon } from "../types/invoice";
import { LOGO_BASE64 } from "./logoData";
import { DELVONA_TTF_BASE64 } from "./fontDelvona";
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_SUBTITLE } from "./termsContent";

/* =========================================================
   Desain PDF minimalis Arah Pulang
   - Latar putih, garis tipis abu-abu, aksen emas
   - Judul besar (hero) memakai font Delvona, isi memakai Times
   - Logo sebagai watermark tipis di setiap halaman
   ========================================================= */

type RGB = [number, number, number];

const C = {
  ink: [28, 28, 28] as RGB,
  grey: [105, 105, 105] as RGB,
  line: [205, 205, 205] as RGB,
  gold: [176, 138, 58] as RGB,
  goldSoft: [251, 247, 238] as RGB,
  green: [22, 145, 78] as RGB,
  red: [196, 48, 48] as RGB,
  white: [255, 255, 255] as RGB,
};

const BANK_INFO = {
  bankName: "BNI",
  accountNumber: "2098478660",
  accountName: "Dzikri Alif Aulia",
};

const CONTACT = {
  name: "Arah Pulang Studio",
  phone: "+62 853-8577-5252",
  tagline: "Collaborate post your reels Journey with us",
  instagram: "@arahpulang.studio",
};

const PAGE = { w: 210, h: 297, mx: 18 };
const RIGHT = PAGE.w - PAGE.mx;
const CONTENT_W = PAGE.w - PAGE.mx * 2;

/** Batas bawah isi di halaman (di atas teks kecil footer) */
const CONTENT_BOTTOM = PAGE.h - 24;
/** Blok "Informasi Pembayaran + Kontak" di bawah halaman terakhir */
const CONTACT_BLOCK_H = 40;
const CONTACT_BLOCK_TOP = PAGE.h - 20 - CONTACT_BLOCK_H;

/* ---------- Font ---------- */

let heroFontName: string | null = null;

function registerFonts(doc: jsPDF) {
  heroFontName = null;
  if (!DELVONA_TTF_BASE64) return;
  try {
    doc.addFileToVFS("Delvona.ttf", DELVONA_TTF_BASE64);
    doc.addFont("Delvona.ttf", "Delvona", "normal");
    heroFontName = "Delvona";
  } catch {
    heroFontName = null;
  }
}

function heroFont(doc: jsPDF, size: number, color: RGB) {
  if (heroFontName) doc.setFont(heroFontName, "normal");
  else doc.setFont("times", "bold");
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function font(doc: jsPDF, size: number, style: "normal" | "bold" | "italic" | "bolditalic", color: RGB) {
  doc.setFont("times", style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

/* ---------- Bentuk dasar ---------- */

function hLine(doc: jsPDF, x1: number, y: number, x2: number, color: RGB = C.line, width = 0.3) {
  doc.setDrawColor(...color);
  doc.setLineWidth(width);
  doc.line(x1, y, x2, y);
}

function dashedLine(doc: jsPDF, x1: number, y: number, x2: number) {
  doc.setDrawColor(...C.line);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(x1, y, x2, y);
  doc.setLineDashPattern([], 0);
}

function setOpacity(doc: jsPDF, opacity: number) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyDoc = doc as any;
  if (typeof anyDoc.GState === "function" && typeof anyDoc.setGState === "function") {
    anyDoc.setGState(new anyDoc.GState({ opacity, "stroke-opacity": opacity }));
  }
}

let logoRatio: number | null = null;
function getLogoRatio(doc: jsPDF): number {
  if (logoRatio) return logoRatio;
  try {
    const p = doc.getImageProperties(LOGO_BASE64);
    logoRatio = p.width / p.height;
  } catch {
    logoRatio = 4;
  }
  return logoRatio;
}

function drawLogo(doc: jsPDF, x: number, y: number, width: number) {
  try {
    doc.addImage(LOGO_BASE64, "PNG", x, y, width, width / getLogoRatio(doc), "logo", "FAST");
  } catch {
    // abaikan kalau logo gagal dimuat
  }
}

/** Watermark logo tipis berulang, seperti bukti transfer bank */
function drawWatermark(doc: jsPDF) {
  const w = 46;
  setOpacity(doc, 0.05);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : w * 0.6;
    for (let col = -1; col < 4; col++) {
      const x = 8 + col * (w + 22) + offset;
      const y = 14 + row * 36;
      if (x + w < 0 || x > PAGE.w) continue;
      drawLogo(doc, x, y, w);
    }
  }
  setOpacity(doc, 1);
}

/* ---------- Halaman ---------- */

function newPage(doc: jsPDF, continueLabel: string): number {
  doc.addPage();
  drawWatermark(doc);
  font(doc, 9.5, "italic", C.gold);
  doc.text(continueLabel, PAGE.mx, 15);
  hLine(doc, PAGE.mx, 18, RIGHT);
  return 28;
}

/** Pindah ke halaman baru kalau ruang tidak cukup */
function ensureSpace(doc: jsPDF, y: number, needed: number, continueLabel: string): number {
  if (y + needed <= CONTENT_BOTTOM) return y;
  return newPage(doc, continueLabel);
}

/** Teks kecil di bawah setiap halaman + nomor halaman */
function drawPageFooters(doc: jsPDF, footerText: string) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    font(doc, 8.5, "italic", C.grey);
    doc.text(footerText, PAGE.w / 2, PAGE.h - 12, { align: "center" });
    if (total > 1) {
      font(doc, 8.5, "normal", C.grey);
      doc.text(`Halaman ${i} dari ${total}`, RIGHT, PAGE.h - 12, { align: "right" });
    }
  }
}

/** Blok bawah: Informasi Pembayaran (kiri) + kontak Arah Pulang (kanan) */
function drawContactBlock(doc: jsPDF, y: number, continueLabel: string, variant: "invoice" | "receipt") {
  // Blok ini selalu di bagian bawah halaman terakhir
  if (y > CONTACT_BLOCK_TOP - 4) newPage(doc, continueLabel);

  const top = CONTACT_BLOCK_TOP;
  hLine(doc, PAGE.mx, top, RIGHT, C.line, 0.3);

  const leftX = PAGE.mx;
  const rightX = PAGE.w / 2 + 6;

  let ly = top + 10;
  font(doc, 11.5, "bold", C.ink);
  doc.text("Informasi Pembayaran", leftX, ly);
  font(doc, 11, "normal", C.ink);
  doc.text(`Bank ${BANK_INFO.bankName}`, leftX, (ly += 7));
  doc.text(`No. Rekening: ${BANK_INFO.accountNumber}`, leftX, (ly += 5.5));
  doc.text(`a.n. ${BANK_INFO.accountName}`, leftX, (ly += 5.5));

  let ry = top + 10;
  font(doc, 11.5, "bold", C.ink);
  doc.text(CONTACT.name, rightX, ry);
  if (variant === "invoice") {
    // Invoice: nomor telepon untuk konfirmasi pembayaran
    font(doc, 11, "normal", C.ink);
    doc.text(`Telepon: ${CONTACT.phone}`, rightX, (ry += 7));
  } else {
    // Receipt: ajakan kolaborasi + Instagram
    font(doc, 11, "italic", C.grey);
    const tagline: string[] = doc.splitTextToSize(CONTACT.tagline, RIGHT - rightX);
    ry += 7;
    doc.text(tagline, rightX, ry);
    ry += tagline.length * 5.5;
    font(doc, 11, "bold", C.gold);
    doc.text(`Instagram ${CONTACT.instagram}`, rightX, ry);
  }

  hLine(doc, PAGE.mx, top + CONTACT_BLOCK_H - 2, RIGHT, C.line, 0.3);
}

function drawNote(doc: jsPDF, note: string, startY: number, continueLabel: string): number {
  if (!note) return startY;
  let y = ensureSpace(doc, startY, 18, continueLabel);
  font(doc, 11.5, "bold", C.ink);
  doc.text("Catatan", PAGE.mx, y);
  y += 6;
  font(doc, 11, "normal", C.grey);
  const lines: string[] = doc.splitTextToSize(note, CONTENT_W);
  lines.forEach((line) => {
    const ny = ensureSpace(doc, y, 5.2, continueLabel);
    if (ny !== y) {
      y = ny;
      font(doc, 11.5, "bold", C.ink);
      doc.text("Catatan (lanjutan)", PAGE.mx, y);
      y += 6;
    }
    font(doc, 11, "normal", C.grey);
    doc.text(line, PAGE.mx, y);
    y += 5.2;
  });
  return y + 4;
}

/* =========================================================
   INVOICE
   ========================================================= */

function drawItemsTable(doc: jsPDF, data: InvoiceData, startY: number, continueLabel: string): number {
  const colPrice = 132; // rata kanan
  const colQty = 147; // tengah
  const nameW = 82;

  const header = (y: number) => {
    hLine(doc, PAGE.mx, y, RIGHT, C.line, 0.3);
    font(doc, 11.5, "bold", C.ink);
    doc.text("Item", PAGE.mx, y + 7);
    doc.text("Harga", colPrice, y + 7, { align: "right" });
    doc.text("Qty", colQty, y + 7, { align: "center" });
    doc.text("Jumlah", RIGHT, y + 7, { align: "right" });
    hLine(doc, PAGE.mx, y + 11, RIGHT, C.line, 0.3);
    return y + 11;
  };

  let y = ensureSpace(doc, startY, 24, continueLabel);
  y = header(y);

  data.items.forEach((item) => {
    font(doc, 11.5, "normal", C.ink);
    const nameLines: string[] = doc.splitTextToSize(item.name, nameW);
    const rowH = Math.max(10.5, nameLines.length * 5 + 5.5);
    const ny = ensureSpace(doc, y, rowH, continueLabel);
    if (ny !== y) y = header(ny);

    font(doc, 11.5, "normal", C.ink);
    doc.text(nameLines, PAGE.mx, y + 7);
    doc.text(formatRupiah(item.price), colPrice, y + 7, { align: "right" });
    doc.text(String(item.qty), colQty, y + 7, { align: "center" });
    doc.text(formatRupiah(item.subtotal), RIGHT, y + 7, { align: "right" });
    y += rowH;
    hLine(doc, PAGE.mx, y, RIGHT);
  });

  return y + 9;
}

function drawInvoiceTotals(doc: jsPDF, data: InvoiceData, startY: number, continueLabel: string): number {
  const labelX = 108;
  const isFull = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const hasPrevDP = isFull && (data.previousDP ?? 0) > 0;

  let y = ensureSpace(doc, startY, 46 + (rincianDiskon(data).length - 1) * 7, continueLabel);

  const row = (label: string, value: string, opts: { bold?: boolean; color?: RGB; size?: number } = {}) => {
    const size = opts.size ?? 11.5;
    font(doc, size, opts.bold ? "bold" : "normal", opts.bold ? C.ink : C.grey);
    doc.text(label, labelX, y);
    font(doc, size, opts.bold ? "bold" : "normal", opts.color ?? C.ink);
    doc.text(value, RIGHT, y, { align: "right" });
  };

  row("Subtotal", formatRupiah(data.subtotal));
  y += 7;
  rincianDiskon(data).forEach((d, i) => {
    if (i > 0) y += 7;
    row(d.label, d.nilai > 0 ? `- ${formatRupiah(d.nilai)}` : formatRupiah(0));
  });
  y += 4.5;
  hLine(doc, labelX, y, RIGHT, C.gold, 0.4);
  y += 8;
  row("TOTAL", formatRupiah(data.total), { bold: true, color: C.gold, size: 14 });

  y += 10;
  if (hasPrevDP) {
    row("DP Terbayar", `- ${formatRupiah(data.previousDP!)}`);
    y += 7;
    row("Sisa Bayar (Pelunasan)", formatRupiah(data.remaining), { bold: true, color: C.red });
  } else if (isFull) {
    row("DP", "Tanpa DP");
    y += 7;
    row("Jumlah Harus Dibayar", formatRupiah(data.remaining), { bold: true, color: C.red });
  } else if (data.dpDue !== undefined) {
    row("DP yang harus dibayar (50%)", formatRupiah(data.dpDue), { bold: true, color: C.green });
    y += 7;
    row("Sisa setelah DP", formatRupiah(data.remaining));
  } else {
    row("Jumlah Terbayar", formatRupiah(data.amountPaid));
    y += 7;
    row("Sisa", formatRupiah(data.remaining), { bold: true, color: C.red });
  }

  return y + 14;
}

export function generateInvoicePDF(data: InvoiceData): void {
  const doc = new jsPDF("p", "mm", "a4");
  registerFonts(doc);
  drawWatermark(doc);

  const docNo = generateFileName("INV", data.paymentType, data.clientName, data.date);
  const label = "Invoice (lanjutan)";

  // Hero
  heroFont(doc, 68, C.ink);
  doc.text("Invoice", PAGE.mx - 1.5, 46);
  font(doc, 10.5, "bold", C.gold);
  doc.text(data.paymentType === "Full Payment" ? "FULL PAYMENT INVOICE" : "DP INVOICE", PAGE.mx, 56);

  font(doc, 11.5, "normal", C.ink);
  doc.text(formatTanggal(data.date), RIGHT, 36, { align: "right" });
  font(doc, 11.5, "bold", C.ink);
  doc.text(`No. ${docNo}`, RIGHT, 43, { align: "right" });

  hLine(doc, PAGE.mx, 64, RIGHT, C.line, 0.3);

  // Tagihan untuk
  font(doc, 11.5, "bold", C.ink);
  doc.text("Tagihan untuk:", PAGE.mx, 74);
  font(doc, 13, "normal", C.ink);
  doc.text(data.clientName, PAGE.mx, 81.5);
  hLine(doc, PAGE.mx, 90, RIGHT, C.line, 0.3);

  let y = drawItemsTable(doc, data, 103, label);
  y = drawInvoiceTotals(doc, data, y + 2, label);
  y = drawNote(doc, data.note, y, label);
  drawContactBlock(doc, y, label, "invoice");
  drawPageFooters(doc, "Dokumen ini dibuat secara otomatis dan sah tanpa tanda tangan.");

  doc.save(docNo + ".pdf");
}

/* =========================================================
   RECEIPT (bukti uang sudah diterima)
   ========================================================= */

function drawReceivedIcon(doc: jsPDF, cx: number, cy: number) {
  // Kertas struk
  doc.setDrawColor(...C.gold);
  doc.setLineWidth(0.7);
  doc.setFillColor(...C.goldSoft);
  doc.roundedRect(cx - 7, cy - 9, 14, 18, 1.5, 1.5, "FD");
  hLine(doc, cx - 4, cy + 3.5, cx + 4, C.gold, 0.6);
  hLine(doc, cx - 4, cy + 6, cx + 1.5, C.gold, 0.6);
  // Lingkaran centang hijau
  doc.setFillColor(...C.green);
  doc.circle(cx, cy - 2.5, 4, "F");
  doc.setDrawColor(...C.white);
  doc.setLineWidth(0.8);
  doc.line(cx - 1.8, cy - 2.5, cx - 0.4, cy - 1.1);
  doc.line(cx - 0.4, cy - 1.1, cx + 2, cy - 4);
}

function drawBadge(doc: jsPDF, text: string, x: number, baseline: number, color: RGB) {
  font(doc, 10, "bold", C.white);
  const w = doc.getTextWidth(text) + 7;
  doc.setFillColor(...color);
  doc.roundedRect(x, baseline - 4.8, w, 6.8, 1.6, 1.6, "F");
  doc.text(text, x + 3.5, baseline);
}

export function generateReceiptPDF(data: InvoiceData): void {
  const doc = new jsPDF("p", "mm", "a4");
  registerFonts(doc);
  drawWatermark(doc);

  const docNo = generateFileName("RCP", data.paymentType, data.clientName, data.date);
  const label = "Receipt (lanjutan)";
  const isFull = data.paymentType === "Full Payment" && data.previousDP !== undefined;
  const hasPrevDP = isFull && (data.previousDP ?? 0) > 0;
  const lunas = data.remaining <= 0;
  const withTerms = data.paymentType === "DP";

  // Ikon + hero (tengah)
  drawReceivedIcon(doc, PAGE.w / 2, 24);
  heroFont(doc, 42, C.ink);
  doc.text("Receipt", PAGE.w / 2, 51, { align: "center" });
  font(doc, 12.5, "normal", C.grey);
  doc.text("Pembayaran telah diterima", PAGE.w / 2, 59, { align: "center" });

  dashedLine(doc, PAGE.mx, 67, RIGHT);

  // Baris "Label : Nilai"
  const colonX = 86;
  const valueX = 91;
  let y = 78;
  const kv = (labelText: string, value: string, opts: { bold?: boolean; color?: RGB } = {}) => {
    font(doc, 11.5, "normal", C.grey);
    const labelLines: string[] = doc.splitTextToSize(labelText, colonX - PAGE.mx - 3);
    doc.text(labelLines, PAGE.mx, y);
    doc.text(":", colonX, y);
    font(doc, 11.5, opts.bold ? "bold" : "normal", opts.color ?? C.ink);
    const lines: string[] = doc.splitTextToSize(value, RIGHT - valueX);
    doc.text(lines, valueX, y);
    y += Math.max(7.5, Math.max(lines.length, labelLines.length) * 5.2 + 2.5);
  };

  // Detail Pembayaran
  font(doc, 13, "bold", C.ink);
  doc.text("Detail Pembayaran", PAGE.mx, y);
  y += 9;
  kv("No. Receipt", docNo);
  kv("Tanggal", formatTanggal(data.date));
  kv("Diterima dari", data.clientName);

  font(doc, 11.5, "normal", C.grey);
  doc.text("Status", PAGE.mx, y);
  doc.text(":", colonX, y);
  drawBadge(doc, lunas ? "Lunas" : "DP Diterima", valueX, y, C.green);
  y += 9;

  font(doc, 11.5, "normal", C.grey);
  doc.text(hasPrevDP ? "Pelunasan Diterima" : "Jumlah Diterima", PAGE.mx, y);
  doc.text(":", colonX, y);
  font(doc, 15, "bold", C.gold);
  doc.text(formatRupiah(data.amountPaid), valueX, y + 0.5);
  y += 7;

  dashedLine(doc, PAGE.mx, y, RIGHT);
  y += 10;

  // Detail Pesanan
  font(doc, 13, "bold", C.ink);
  doc.text("Detail Pesanan", PAGE.mx, y);
  y += 9;
  data.items.forEach((item) => {
    y = ensureSpace(doc, y, 8, label);
    kv(`${item.name}  x${item.qty}`, formatRupiah(item.subtotal));
  });
  if (data.discount > 0) rincianDiskon(data).forEach((d) => kv(d.label, `- ${formatRupiah(d.nilai)}`));
  y = ensureSpace(doc, y, 30, label);
  kv("Total Transaksi", formatRupiah(data.total), { bold: true });
  if (hasPrevDP) kv("DP Terbayar Sebelumnya", formatRupiah(data.previousDP!));
  kv("Sisa Pembayaran", formatRupiah(Math.max(0, data.remaining)), {
    bold: true,
    color: data.remaining > 0 ? C.red : C.green,
  });

  y -= 2;
  dashedLine(doc, PAGE.mx, y, RIGHT);
  y += 8;

  // Highlight Terms & Conditions (khusus Receipt DP)
  let termsBox: { page: number; x: number; y: number } | null = null;
  if (withTerms) {
    y = ensureSpace(doc, y, 28, label);
    const boxH = 23;
    doc.setFillColor(...C.goldSoft);
    doc.setDrawColor(...C.gold);
    doc.setLineWidth(0.6);
    doc.roundedRect(PAGE.mx, y, CONTENT_W, boxH, 2, 2, "FD");
    doc.setFillColor(...C.gold);
    doc.rect(PAGE.mx + 0.3, y + 2, 2, boxH - 4, "F");
    termsBox = { page: doc.getNumberOfPages(), x: PAGE.mx + 7, y: y + 8.5 };
    font(doc, 11, "normal", C.ink);
    const body: string[] = doc.splitTextToSize(
      "Dengan melakukan pembayaran DP ini, klien dianggap telah membaca, memahami, dan menyetujui seluruh Terms & Conditions Arah Pulang Studio.",
      CONTENT_W - 12
    );
    doc.text(body, PAGE.mx + 7, y + 15);
    y += boxH + 9;
  }

  y = drawNote(doc, data.note, y, label);
  drawContactBlock(doc, y, label, "receipt");

  if (withTerms) {
    const firstTermsPage = doc.getNumberOfPages() + 1;
    drawTermsPages(doc);
    const lastTermsPage = doc.getNumberOfPages();
    if (termsBox) {
      doc.setPage(termsBox.page);
      font(doc, 12, "bold", C.gold);
      const range =
        firstTermsPage === lastTermsPage ? `halaman ${firstTermsPage}` : `halaman ${firstTermsPage}–${lastTermsPage}`;
      doc.text(`Termasuk Terms & Conditions (${range})`, termsBox.x, termsBox.y);
      doc.setPage(lastTermsPage);
    }
  }

  drawPageFooters(doc, "Dokumen ini adalah bukti pembayaran yang sah.");
  doc.save(docNo + ".pdf");
}

/* =========================================================
   TERMS & CONDITIONS (di belakang Receipt DP)
   ========================================================= */

function drawTermsPages(doc: jsPDF) {
  const label = "Terms & Conditions (lanjutan)";
  const left = PAGE.mx;
  const width = CONTENT_W;
  const lineH = 5;
  const size = 10.5;

  doc.addPage();
  drawWatermark(doc);

  heroFont(doc, 36, C.ink);
  doc.text("Terms & Conditions", left - 0.5, 34);
  font(doc, 10, "bold", C.gold);
  doc.text(TERMS_SUBTITLE, left, 43);
  hLine(doc, left, 49, RIGHT, C.line, 0.3);

  let y = 58;

  const write = (text: string, x: number, w: number, color: RGB = C.ink) => {
    font(doc, size, "normal", color);
    const lines: string[] = doc.splitTextToSize(text, w);
    lines.forEach((line) => {
      y = ensureSpace(doc, y, lineH, label);
      font(doc, size, "normal", color);
      doc.text(line, x, y);
      y += lineH;
    });
  };

  write(TERMS_INTRO, left, width, C.grey);
  y += 3;

  TERMS_SECTIONS.forEach((section) => {
    y += 5;
    y = ensureSpace(doc, y, 18, label);
    font(doc, 12, "bold", C.gold);
    doc.text(section.title, left, y);
    y += 2.5;
    hLine(doc, left, y, RIGHT);
    y += 6;

    if (section.intro) {
      write(section.intro, left, width);
      y += 1;
    }

    section.items?.forEach((item, i) => {
      y = ensureSpace(doc, y, lineH, label);
      font(doc, size, "normal", C.grey);
      doc.text(`${i + 1}.`, left + 1, y);
      write(item.text, left + 7, width - 7);

      item.sub?.forEach((sub) => {
        y = ensureSpace(doc, y, lineH, label);
        doc.setFillColor(...C.gold);
        doc.circle(left + 10, y - 1.3, 0.7, "F");
        write(sub, left + 13, width - 13);
      });

      if (item.after) write(item.after, left + 7, width - 7);
      y += 1;
    });

    section.bullets?.forEach((b) => {
      y = ensureSpace(doc, y, lineH, label);
      doc.setFillColor(...C.gold);
      doc.circle(left + 3, y - 1.3, 0.7, "F");
      write(b, left + 6, width - 6);
    });
  });
}
