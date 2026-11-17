// Isi Terms & Conditions Arah Pulang Studio.
// Dicetak di belakang PDF Receipt DP. Ubah teks di file ini kalau T&C berubah.
// Versi: November 2026 (paket Mini Clip, Cinema Pro, Jabal)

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
      { text: "Syarat dan ketentuan ini berlaku untuk paket Mini Clip, Cinema Pro, dan Jabal (Documentation Only maupun All-in)." },
      { text: "Seluruh proses dokumentasi dilakukan menyesuaikan kondisi lapangan, regulasi setempat, serta kebijakan petugas (Askar)." },
      { text: "Klien memahami bahwa hasil dokumentasi bersifat situasional dan tidak dapat disamakan dengan sesi foto komersial di luar Tanah Suci." },
    ],
  },
  {
    title: "2. ISI PAKET",
    intro:
      "Isi utama dari paket Single, Couple, Family, dan Big Family adalah sama; yang membedakan adalah jumlah peserta, harga dan kuantitas bergantung pada variasi yang diambil (Mini Clip/Cinema Pro). Jumlah Raw bersifat target dan menyesuaikan kondisi lapangan.",
    items: [
      {
        text: "Mini Clip (Makkah atau Madinah):",
        sub: [
          "Storyboard eksklusif",
          "1 Video Cinematic (35–40 detik)",
          "15 Photo Edit",
          "Raw: 35 Photo & 35 Video",
          "Spot terpilih (1 grup spot, lihat poin 3)",
          "Google Drive Storage 3 bulan",
          "Durasi pengambilan ±1 jam",
        ],
      },
      {
        text: "Cinema Pro (Makkah atau Madinah):",
        sub: [
          "Storyboard eksklusif",
          "1 Video Cinematic (60 detik)",
          "20 Photo Edit",
          "Raw: 75 Photo & 75 Video",
          "Semua spot di kota yang dipilih",
          "+ 1 Trending Video (30 detik)",
          "+ Album Digital / Carousel (1 file siap cetak)",
          "+ Memorial Box (1 box isi 4 unit: 2 Parfum Linen & Room (antibakteri), 1 Photo Card, 1 Pocket Book)",
          "Google Drive Storage 12 bulan",
          "Durasi pengambilan ±2 jam",
        ],
      },
      {
        text: "Jabal - Documentation Only:",
        sub: [
          "Storyboard eksklusif",
          "1 Video Cinematic (60 detik)",
          "20 Photo Edit",
          "Raw: 75 Photo & 75 Video",
          "Google Drive Storage 12 bulan",
          "Durasi pengambilan 1,5–2 jam",
          "Tidak termasuk transportasi; klien bertemu tim di lokasi",
        ],
      },
      {
        text: "Jabal - Signature:",
        sub: [
          "Storyboard eksklusif",
          "1 Video Cinematic (60 detik)",
          "20 Photo Edit",
          "Raw: 75 Photo & 75 Video",
          "Google Drive Storage 12 bulan",
          "Durasi pengambilan 1,5–2 jam",
          "+ Transportasi (penjemputan dari hotel klien)",
          "+ Snack & Fruit",
          "+ Property: karpet, lampu, keranjang buah, dan teko",
          "+ 1 Trending Video (30 detik)",
          "+ Album Digital / Carousel (1 file siap cetak)",
          "+ Memorial Box (1 box isi 4 unit: 2 Parfum Linen & Room antibakteri, 1 Photo Card, 1 Pocket Book)",
        ],
      },
    ],
  },
  {
    title: "3. LOKASI PENGAMBILAN",
    items: [
      {
        text: "Spot di kota Makkah:",
        sub: [
          "Outer: Pelataran Masjidil Haram, Jabal Omar, Mekkah Tower, Eskalator Viral",
          "Inner: Area Kakbah, Area Mathaf, Internal Masjidil Haram, Gate King Abdul Aziz (apabila mendapatkan izin petugas)",
        ],
      },
      {
        text: "Spot di kota Madinah:",
        sub: [
          "Selatan: Gate 333, Area Payung, Pintu Emas (apabila kondisi memungkinkan)",
          "Utara: Masjid Ghamamah, Kubah Hijau, Tangga Viral (apabila mendapatkan izin petugas)",
        ],
      },
      { text: "Paket Mini Clip memilih 1 (satu) grup spot dari kota yang dipilih: Outer atau Inner (Makkah), Selatan atau Utara (Madinah)." },
      { text: "Paket Cinema Pro mencakup semua spot di kota yang dipilih." },
      { text: "Paket Jabal memilih 1 (satu) lokasi: Jabal Khandamah atau Jabal Khudai. Kedua lokasi tidak dapat digabung dalam satu sesi." },
      { text: "Jam pengambilan paket Jabal dapat disesuaikan dengan permintaan klien, selama disepakati sebelumnya." },
    ],
  },
  {
    title: "4. SISTEM PEMBAYARAN",
    items: [
      {
        text: "Pembayaran dilakukan 2 (dua) kali:",
        sub: [
          "Pembayaran pertama (Commitment Fee) untuk pemesanan kuota shoot",
          "Pembayaran kedua (Pelunasan) setelah prosesi pengambilan selesai",
        ],
      },
      {
        text: "Besaran Commitment Fee:",
        sub: ["Mini Clip: 50% dari harga paket", "Cinema Pro: Rp 500.000", "Jabal: minimal Rp 500.000"],
      },
      { text: "Jadwal pengambilan dianggap terkonfirmasi setelah Commitment Fee diterima." },
      { text: "Klien dapat melihat preview hasil sebelum pelunasan. File final (video edit, photo edit, Raw, dan akses Google Drive) dikirim setelah pelunasan diterima." },
      { text: "Commitment Fee tidak dapat dikembalikan dalam kondisi apa pun, namun dapat digunakan untuk 1 (satu) kali perubahan jadwal sesuai poin 6." },
      { text: "Pembayaran hanya dilakukan ke rekening yang tercantum pada invoice resmi Arah Pulang Studio. Arah Pulang Studio tidak bertanggung jawab atas pembayaran ke rekening lain." },
    ],
  },
  {
    title: "5. JADWAL & KEHADIRAN",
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
    title: "6. PERUBAHAN & PEMBATALAN",
    items: [
      { text: "Klien mendapatkan kuota perubahan jadwal sebanyak 1 (satu) kali selama masa layanan, dengan konfirmasi paling lambat H-1 sebelum jadwal pengambilan." },
      { text: "Perubahan jadwal karena kondisi kesehatan klien atau force majeure tidak mengurangi kuota perubahan jadwal." },
      {
        text: "Pembatalan sepihak oleh klien:",
        sub: [
          "Tidak berhak atas pengembalian dana",
          "Tidak dapat dipindahkan ke jamaah lain tanpa persetujuan manajemen Arah Pulang Studio",
        ],
      },
      { text: "Arah Pulang Studio berhak membatalkan atau menunda sesi jika kondisi lapangan tidak memungkinkan secara adab dan keamanan. Sesi akan dijadwalkan ulang di hari lain." },
    ],
  },
  {
    title: "7. PROSES PENGAMBILAN",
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
    ],
  },
  {
    title: "8. EDITING, REVISI & MUSIK",
    items: [
      {
        text: "Kuota revisi video edit:",
        sub: ["Mini Clip: 1 kali revisi minor", "Cinema Pro: 2 kali revisi minor", "Jabal (Documentation Only & All-in): 1 kali revisi minor"],
      },
      {
        text: "Yang termasuk revisi minor:",
        sub: ["Memotong atau menggeser klip", "Mengganti klip dengan file Raw yang sudah ada", "Penyesuaian warna", "Perubahan teks atau judul"],
      },
      {
        text: "Yang tidak termasuk revisi:",
        sub: ["Mengganti lagu", "Mengganti konsep atau urutan cerita", "Menambah durasi video"],
      },
      { text: "Permintaan revisi diajukan paling lambat 3 (tiga) hari setelah video dikirim. Setelah batas tersebut, video dianggap final." },
      {
        text: "Jika klien menyerahkan lagu sendiri, maka:",
        sub: [
          "Klien harus menyertakan \"Judul - Penyanyi - Detik mulai\", contoh: \"Salla Alayka Rahman - Maher Zain - Detik 5.00\"",
          "Lagu dianggap final dan tidak dapat diganti setelah video diproses",
          "Arah Pulang Studio tidak bertanggung jawab atas klaim hak cipta",
        ],
      },
      { text: "Jika lagu diserahkan ke tim, pemilihan lagu bersifat final dan tidak dapat diganti setelah video diproses." },
    ],
  },
  {
    title: "9. WAKTU PENGERJAAN & DELIVERY FILE",
    items: [
      {
        text: "Video utama dikirim paling lambat (dihitung dalam hari kalender sejak hari pengambilan):",
        sub: [
          "Mini Clip: 2–3 hari",
          "Cinema Pro: 1 hari; bonus (Trending Video & Album Digital) dikirim pada hari berikutnya",
          "Jabal: 1–2 hari",
        ],
      },
      { text: "File dikirim melalui Google Drive atau WhatsApp Document." },
      { text: "Akses Google Drive berlaku sesuai paket (3 bulan untuk Mini Clip, 12 bulan untuk Cinema Pro dan Jabal) sejak tanggal pengiriman." },
      { text: "Kehilangan file setelah masa akses berakhir bukan tanggung jawab Arah Pulang Studio." },
    ],
  },
  {
    title: "10. HAK CIPTA & PENGGUNAAN KONTEN",
    items: [
      { text: "Hak cipta karya sepenuhnya milik Arah Pulang Studio." },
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
    title: "11. ETIKA & KEPATUHAN",
    items: [
      {
        text: "Klien wajib:",
        sub: ["Berpakaian sesuai ketentuan syariat dan aturan Masjid", "Menjaga sikap selama sesi dokumentasi"],
      },
      {
        text: "Tim berhak menghentikan sesi apabila klien melakukan tindakan yang:",
        sub: ["Mengganggu jamaah lain", "Melanggar aturan setempat", "Tidak sesuai adab ibadah"],
      },
    ],
  },
  {
    title: "12. FORCE MAJEURE",
    intro:
      "Arah Pulang Studio tidak bertanggung jawab atas keterlambatan, pembatalan, atau kegagalan dokumentasi akibat kejadian di luar kendali seperti berikut. Dalam kondisi ini, sesi dijadwalkan ulang di hari lain:",
    bullets: [
      "Penutupan area Masjid atau lokasi Jabal",
      "Kepadatan ekstrem jamaah",
      "Cuaca",
      "Kebijakan pemerintah atau otoritas setempat",
    ],
  },
  {
    title: "13. PERSETUJUAN",
    intro:
      "Dengan melakukan pembayaran untuk pesanan, klien menyatakan setuju tanpa paksaan terhadap seluruh Terms & Conditions ini.",
  },
];
