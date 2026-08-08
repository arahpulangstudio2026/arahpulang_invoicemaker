# Arah Pulang — Invoice & Receipt Generator

Aplikasi web untuk membuat dokumen Invoice dan Receipt dalam format PDF secara otomatis, dengan branding **Arah Pulang** (Videography & Photography Umroh).

## Project Status

- **Project Type**: React + TypeScript Web Application
- **Entry Point**: `src/main.tsx`
- **Build System**: Vite 7.0.0
- **Styling System**: Tailwind CSS 3.4.17
- **PDF Library**: jsPDF
- **Price List Storage**: localStorage (editable from UI)
- **Branding**: White & Gold color scheme, Playfair Display serif font (headings), Inter sans-serif (body)

## Fitur Utama

- Form input data client, item, dan pembayaran
- **Daftar harga paket editable dari UI** (klik ikon ⚙️ di header)
- Perhitungan otomatis: subtotal, diskon, total, sisa pembayaran
- **DP otomatis 50% dari total** (subtotal - diskon, bisa di-override manual)
- **Input angka smooth** (diskon & DP: tidak stuck angka 0)
- **Format nama file otomatis**: `INVFP-Asma-020326.pdf`
- Generate PDF Invoice dan Receipt terpisah (A4, print-ready)
- **Logo Arah Pulang** di setiap PDF header
- **Font serif (Times)** pada PDF, **Playfair Display** pada UI
- Preview dokumen sebelum download
- **Optimasi UI iPhone series**: safe-area support, sticky header, target sentuh minimal 44px, input mobile-friendly
- **Tombol Hapus Semua Data** pada tampilan pengisian data (dengan konfirmasi)
- Tema warna: putih dan emas (#C5A55A)

## Format Nama File

- `{DOC}{PAY}-{NAMA}-{DDMMYY}.pdf`
- INV = Invoice, RCP = Receipt
- FP = Full Payment, DP = Down Payment
- Contoh: `INVFP-Asma-020326.pdf`, `RCPDP-Asma-020326.pdf`

## Daftar Harga Paket (Default)

| Paket | Harga |
|---|---|
| Single Mecca | Rp1.870.000 |
| Couple Mecca | Rp1.990.000 |
| Family Mecca | Rp2.250.000 |
| Big Family Mecca | Rp2.650.000 |
| Single Madina | Rp1.870.000 |
| Couple Madina | Rp1.990.000 |
| Family Madina | Rp2.250.000 |
| Big Family Madina | Rp2.650.000 |
| Add Video | Rp300.000 |
| Add 30 Foto Edit | Rp250.000 |
| Add 50 Foto Edit | Rp350.000 |

## Logic Perhitungan

- Subtotal = Σ(harga × qty) semua item
- Total = Subtotal - Diskon
- DP: Paid = 50% Total (auto) atau manual, Remaining = Total - Paid
- Full Payment: Paid = Total, Remaining = 0

## Architecture

```
src/
├── types/invoice.ts            # Types, price list, localStorage, utilities
├── utils/pdfGenerator.ts       # PDF generation with logo & gold theme
├── utils/logoData.ts           # Base64 logo data for PDF embedding
├── assets/logo-arahpulang.png  # Logo file for UI
├── components/InvoiceForm.tsx   # Main form + price list manager
├── App.tsx                      # App entry
└── index.css                    # Global styles
```
