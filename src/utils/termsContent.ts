// Isi Terms & Conditions Arah Pulang Studio.
// Dicetak di belakang PDF Receipt DP. Ubah teks di file ini kalau T&C berubah.

export type TermsItem = {
  text: string;
  /** Sub-poin (ditampilkan dengan tanda bulat kecil) */
  sub?: string[];
  /** Kalimat lanjutan setelah sub-poin (tanpa nomor) */
  after?: string;
};

export type TermsSection = {
  title: string;
  /** Paragraf pembuka (opsional) */
  intro?: string;
  /** Poin bernomor */
  items?: TermsItem[];
  /** Poin tanpa nomor (bullet) */
  bullets?: string[];
};

export const TERMS_TITLE = "TERMS & CONDITIONS";
export const TERMS_SUBTITLE = "LAYANAN DOKUMENTASI ARAH PULANG";
export const TERMS_INTRO =
  "Dengan menggunakan layanan Arah Pulang Studio, klien dianggap telah membaca, memahami, dan menyetujui seluruh syarat dan ketentuan berikut:";

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: "1. KETENTUAN UMUM",
    items: [
      { text: "Arah Pulang Studio adalah layanan dokumentasi ibadah Umroh yang mengutamakan adab, kekhusyukan, dan kepatuhan terhadap aturan Tanah Suci." },
      { text: "Seluruh proses dokumentasi dilakukan menyesuaikan kondisi lapangan, regulasi setempat, serta kebijakan petugas (Askar)." },
      { text: "Klien memahami bahwa hasil dokumentasi bersifat situasional dan tidak dapat disamakan dengan sesi foto komersial di luar Tanah Suci." },
    ],
  },
  {
    title: "2. JADWAL & KEHADIRAN",
    items: [
      { text: "Klien wajib hadir tepat waktu sesuai jadwal dan titik temu yang telah disepakati." },
      {
        text: "Keterlambatan klien dapat menyebabkan:",
        sub: ["Pengurangan durasi pengambilan", "Perubahan spot", "Pengurangan jumlah output"],
      },
      { text: "Jika klien tidak hadir tanpa konfirmasi, maka sesi dianggap hangus dan tidak dapat dijadwalkan ulang." },
    ],
  },
  {
    title: "3. PERUBAHAN & PEMBATALAN",
    items: [
      {
        text: "Perubahan jadwal hanya dapat dilakukan berdasarkan:",
        sub: ["Kondisi kesehatan klien", "Force majeure (cuaca ekstrem, penutupan area, kepadatan jamaah, dll)"],
      },
      {
        text: "Pembatalan sepihak oleh klien:",
        sub: [
          "Tidak berhak atas pengembalian dana",
          "Tidak dapat dipindahkan ke jamaah lain tanpa persetujuan manajemen Arah Pulang Studio.",
        ],
      },
      { text: "Arah Pulang Studio berhak membatalkan atau menunda sesi jika kondisi lapangan tidak memungkinkan secara adab dan keamanan." },
      { text: "Pembatalan layanan wajib dikonfirmasi paling lambat H-1 sebelum jadwal pengambilan." },
      { text: "Klien mendapatkan kuota perubahan jadwal sebanyak 1 (satu) kali perubahan selama masa layanan." },
    ],
  },
  {
    title: "4. PROSES PENGAMBILAN",
    items: [
      { text: "Pengambilan dilakukan secara natural dan tidak mengganggu ibadah." },
      {
        text: "Tidak diperkenankan:",
        sub: [
          "Permintaan pengambilan yang melanggar aturan Masjid",
          "Menggunakan pakaian yang dinilai melanggar hukum syariat",
        ],
      },
      { text: "Klien wajib mengikuti arahan tim demi keamanan dan kelancaran proses." },
      {
        text: "Lokasi pengambilan di kota Mekkah:",
        sub: [
          "Area Thawaf",
          "Tangga Mathaf",
          "Interior Masjidil Haram",
          "Jabal Omar",
          "Mekkah Tower",
          "Gate King Abdul Aziz (apabila mendapatkan izin petugas)",
        ],
      },
      {
        text: "Lokasi pengambilan gambar di kota Madinah:",
        sub: [
          "Gate 333",
          "Karpet pelataran Nabawi",
          "Tangga viral (apabila mendapatkan izin petugas)",
          "Area Kubah Hijau",
          "Masjid Ghamamah",
        ],
      },
      { text: "Durasi pengambilan gambar selama 1,5 s/d 2 Jam" },
    ],
  },
  {
    title: "5. OUTPUT & HASIL DOKUMENTASI",
    items: [
      { text: "Jumlah file photo dan video berjumlah 100 item bersifat estimasi, bukan mutlak, dan menyesuaikan kondisi lapangan." },
      {
        text: "Klien mendapatkan dalam satu paket:",
        sub: ["Semua file RAW (Photo dan Video)", "Satu video edit", "Photo edit 20"],
      },
      { text: "Klien mendapatkan kesempatan untuk merevisi hasil video edit yang telah klien review sebanyak 1 kali" },
    ],
  },
  {
    title: "6. EDITING & MUSIK",
    items: [
      {
        text: "Jika klien menyerahkan lagu sendiri, maka:",
        sub: [
          "Client harus menyertakan \"Judul - Penyanyi - bagian mulai\", contoh: \"Salla Alayka Rahman - Maher Zain - Detik 5.00\"",
          "Lagu dianggap final",
          "Tidak dapat diganti setelah video diproses",
          "Arah Pulang tidak bertanggung jawab atas klaim hak cipta",
        ],
      },
      {
        text: "Jika lagu diserahkan ke tim:",
        sub: ["Pemilihan lagu bersifat final", "Tidak dapat diganti setelah video diproses"],
      },
    ],
  },
  {
    title: "7. DELIVERY FILE",
    items: [
      { text: "File dikirim melalui Google Drive atau WhatsApp Document." },
      { text: "Akses Google Drive berlaku maksimal 1 bulan sejak tanggal pengiriman." },
      { text: "Kehilangan file setelah masa akses berakhir bukan tanggung jawab Arah Pulang Studio." },
    ],
  },
  {
    title: "8. HAK CIPTA & PENGGUNAAN KONTEN",
    items: [
      { text: "Hak cipta karya sepenuhnya milik Arah Pulang." },
      { text: "Klien berhak menggunakan hasil dokumentasi untuk keperluan pribadi dan non-komersial." },
      {
        text: "Arah Pulang Studio berhak menggunakan karya untuk:",
        sub: ["Portofolio", "Media sosial", "Website"],
        after: "Dengan tetap menjaga adab dan privasi klien.",
      },
      { text: "Klien dapat mengajukan permintaan khusus untuk tidak dipublikasikan secara tertulis sebelum sesi dimulai." },
    ],
  },
  {
    title: "9. ETIKA & KEPATUHAN",
    items: [
      {
        text: "Klien wajib:",
        sub: ["Berpakaian sesuai ketentuan syariat dan aturan Masjid.", "Menjaga sikap selama sesi dokumentasi"],
      },
      {
        text: "Tim berhak menghentikan sesi apabila klien melakukan tindakan yang:",
        sub: ["Mengganggu jamaah lain", "Melanggar aturan setempat", "Tidak sesuai adab ibadah"],
      },
    ],
  },
  {
    title: "10. FORCE MAJEURE",
    intro:
      "Arah Pulang Studio tidak bertanggung jawab atas keterlambatan, pembatalan, atau kegagalan dokumentasi akibat kejadian di luar kendali seperti:",
    bullets: [
      "Penutupan area Masjid",
      "Kepadatan ekstrem jamaah",
      "Cuaca",
      "Kebijakan pemerintah atau otoritas setempat",
    ],
  },
  {
    title: "11. PERSETUJUAN",
    intro:
      "Dengan melakukan pembayaran untuk pesanan, klien menyatakan setuju tanpa paksaan terhadap seluruh Terms & Conditions ini.",
  },
];
