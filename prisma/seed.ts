import "dotenv/config";
import {
  PrismaClient,
  Role,
  Priority,
  TicketStatus,
  TicketEventType,
  NotifEvent,
} from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { TEST_ACCOUNTS, TEST_PASSWORD, seedRefusalReason } from "./test-accounts";

// Sama dengan BcryptPasswordHasher (yang tidak ikut ke image migrator):
// potong ke 72 byte agar cocok dengan verifikasi saat login.
// Pengecualian port Bun.* (TESTING.md §2a): seed adalah skrip, bukan kode aplikasi.
const hashPassword = (plain: string) =>
  Bun.password.hash(new TextEncoder().encode(plain).subarray(0, 72), { algorithm: "bcrypt", cost: 10 });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// Shift all mock dates from 2024 → 2026 to keep them relevant.
function shift(iso: string): Date {
  return new Date(iso.replace(/^2024/, "2026"));
}
// Round a date down to the day (zero-knowledge feedback timestamps).
function dayOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// username = first NAME word lowercased, skipping leading honorific titles
// (e.g. "Ahmad Suhardi" → "ahmad", "Drs. Hardiansyah" → "hardiansyah").
const TITLE_TOKENS = new Set(["drs", "dr", "ir", "h", "hj", "prof"]);
function usernameOf(nama: string): string {
  const words = nama.split(/\s+/);
  const first =
    words.find((w) => !TITLE_TOKENS.has(w.replace(/\.$/, "").toLowerCase())) ??
    words[0];
  return first
    .replace(/\.$/, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

// Satu sandi untuk akun demo dan akun uji (TESTING.md §4).
const DEFAULT_PASSWORD = TEST_PASSWORD;

// ─── Source data (ported PERSIS dari ui_kits/ticketing/data.jsx) ──────────────

const BIDANG = [
  { slug: "ipds", label: "IPDS", namaLengkap: "Integrasi Pengolahan & Diseminasi Statistik", color: "214 89% 45%" },
  { slug: "umum", label: "Umum", namaLengkap: "Subbagian Umum", color: "32 95% 44%" },
  { slug: "keuangan", label: "Keuangan", namaLengkap: "Subbagian Keuangan", color: "160 84% 33%" },
  { slug: "kepegawaian", label: "Kepegawaian", namaLengkap: "Subbagian Kepegawaian & Hukum", color: "262 72% 52%" },
  { slug: "layanan", label: "Layanan", namaLengkap: "Pelayanan Statistik Terpadu (PST)", color: "330 72% 50%" },
];

const KATEGORI = [
  { slug: "ti", label: "Gangguan TI", bidang: "ipds", icon: "monitor", deskripsi: "Perangkat, jaringan, sistem internal", slaJam: 24 },
  { slug: "aplikasi", label: "Permintaan Aplikasi", bidang: "ipds", icon: "wifi", deskripsi: "Akun, akses, pengembangan aplikasi", slaJam: 72 },
  { slug: "pengadaan", label: "Pengadaan", bidang: "umum", icon: "package", deskripsi: "Permintaan barang & jasa", slaJam: 168 },
  { slug: "sarpras", label: "Sarana & Prasarana", bidang: "umum", icon: "building", deskripsi: "Gedung, ruang, fasilitas kantor", slaJam: 48 },
  { slug: "keuangan", label: "Keuangan & SPPD", bidang: "keuangan", icon: "wallet", deskripsi: "Perjalanan dinas, reimbursement, honor", slaJam: 72 },
  { slug: "kepegawaian", label: "Cuti & Kepegawaian", bidang: "kepegawaian", icon: "calendar", deskripsi: "Cuti, mutasi, SK, administrasi pegawai", slaJam: 72 },
  { slug: "data", label: "Permintaan Data", bidang: "layanan", icon: "database", deskripsi: "Layanan data statistik & rekomendasi", slaJam: 72 },
];

const FEEDBACK_KATEGORI = [
  { slug: "fasilitas", label: "Fasilitas", icon: "building" },
  { slug: "layanan", label: "Layanan", icon: "headphones" },
  { slug: "sistem", label: "Sistem", icon: "monitor" },
  { slug: "sdm", label: "SDM", icon: "users" },
  { slug: "lainnya", label: "Lainnya", icon: "tag" },
];

type UserSeed = {
  key: string; // u1..u10 + pimpinan
  nama: string;
  nip: string;
  roles: Role[];
  bidangSlug?: string; // admins → bidang slug
  unitKerja?: string; // pegawai → free text
  inisial: string;
};

const USERS: UserSeed[] = [
  { key: "u1", nama: "Ahmad Suhardi", nip: "19850312", roles: [Role.PEGAWAI], unitKerja: "Statistik Sosial", inisial: "AS" },
  { key: "u2", nama: "Dewi Lestari", nip: "19900521", roles: [Role.ADMIN], bidangSlug: "ipds", inisial: "DL" },
  { key: "u3", nama: "Bayu Pratama", nip: "19880714", roles: [Role.ADMIN], bidangSlug: "umum", inisial: "BP" },
  { key: "u4", nama: "Siti Nurhaliza", nip: "19920908", roles: [Role.PEGAWAI], unitKerja: "Neraca Wilayah", inisial: "SN" },
  // Rizky Maulana: PEGAWAI + SUPERADMIN — demo multi-role / profile switcher.
  { key: "u5", nama: "Rizky Maulana", nip: "19830101", roles: [Role.PEGAWAI, Role.SUPERADMIN], unitKerja: "Bagian Umum", inisial: "RM" },
  { key: "u6", nama: "Putri Andini", nip: "19950317", roles: [Role.PEGAWAI], unitKerja: "Distribusi", inisial: "PA" },
  { key: "u7", nama: "Indah Permata", nip: "19910204", roles: [Role.ADMIN], bidangSlug: "keuangan", inisial: "IP" },
  { key: "u8", nama: "Fajar Nugroho", nip: "19870630", roles: [Role.ADMIN], bidangSlug: "kepegawaian", inisial: "FN" },
  { key: "u9", nama: "Lia Marlina", nip: "19930812", roles: [Role.ADMIN], bidangSlug: "layanan", inisial: "LM" },
  { key: "u10", nama: "Eko Saputra", nip: "19960125", roles: [Role.PEGAWAI], unitKerja: "Statistik Produksi", inisial: "ES" },
  // Tambahan: pimpinan (dashboard analitik)
  { key: "pimpinan", nama: "Drs. Hardiansyah", nip: "19800505", roles: [Role.PIMPINAN], unitKerja: "Kepala BPS Provinsi", inisial: "DH" },
];

type RiwayatSeed = { t: string; who: string; tipe: TicketEventType; teks: string };
type TicketSeed = {
  kode: string;
  judul: string;
  kategori: string;
  prioritas: Priority;
  status: TicketStatus;
  pelapor: string;
  assignee: string | null;
  dibuat: string;
  diperbarui: string;
  deskripsi: string;
  rating?: number;
  ulasan?: string;
  riwayat: RiwayatSeed[];
};

const TICKETS: TicketSeed[] = [
  {
    kode: "TKT-2026-0312", judul: "Tidak bisa akses VPN kantor dari rumah",
    kategori: "ti", prioritas: Priority.TINGGI, status: TicketStatus.DIPROSES,
    pelapor: "u1", assignee: "u2", dibuat: "2024-06-03T08:14:00", diperbarui: "2024-06-04T10:02:00",
    deskripsi: 'Sejak kemarin sore koneksi VPN selalu gagal dengan error "authentication failed", padahal kredensial sudah benar. Saya perlu akses ke server pengolahan untuk menyelesaikan tabulasi Susenas.',
    riwayat: [
      { t: "2024-06-03T08:14:00", who: "u1", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-06-03T09:30:00", who: "u2", tipe: TicketEventType.STATUS, teks: "Status diubah Baru → Diproses." },
      { t: "2024-06-03T09:32:00", who: "u2", tipe: TicketEventType.KOMENTAR, teks: "Sedang kami periksa di sisi server otentikasi. Mohon coba lagi dalam 1 jam." },
      { t: "2024-06-04T10:02:00", who: "u1", tipe: TicketEventType.KOMENTAR, teks: "Masih belum bisa, error-nya sama." },
    ],
  },
  {
    kode: "TKT-2026-0311", judul: "Permintaan akun akses aplikasi Bridging SIPD",
    kategori: "aplikasi", prioritas: Priority.SEDANG, status: TicketStatus.BARU,
    pelapor: "u4", assignee: null, dibuat: "2024-06-04T13:40:00", diperbarui: "2024-06-04T13:40:00",
    deskripsi: "Mohon dibuatkan akun untuk mengakses aplikasi Bridging SIPD atas nama saya, untuk keperluan penyusunan PDRB triwulanan.",
    riwayat: [{ t: "2024-06-04T13:40:00", who: "u4", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." }],
  },
  {
    kode: "TKT-2026-0309", judul: "AC ruang rapat lantai 2 tidak dingin",
    kategori: "sarpras", prioritas: Priority.SEDANG, status: TicketStatus.SELESAI,
    pelapor: "u6", assignee: "u3", dibuat: "2024-06-01T07:50:00", diperbarui: "2024-06-02T15:20:00",
    deskripsi: "AC di ruang rapat besar lantai 2 hanya mengeluarkan angin tanpa pendinginan. Mengganggu kegiatan rapat koordinasi.",
    riwayat: [
      { t: "2024-06-01T07:50:00", who: "u6", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-06-01T10:00:00", who: "u3", tipe: TicketEventType.STATUS, teks: "Status diubah Baru → Diproses." },
      { t: "2024-06-02T15:20:00", who: "u3", tipe: TicketEventType.STATUS, teks: "Status diubah Diproses → Selesai. Teknisi sudah mengisi freon." },
    ],
  },
  {
    kode: "TKT-2026-0305", judul: "Pengadaan kertas HVS A4 untuk pencetakan kuesioner",
    kategori: "pengadaan", prioritas: Priority.RENDAH, status: TicketStatus.DITUTUP,
    pelapor: "u1", assignee: "u3", dibuat: "2024-05-28T09:00:00", diperbarui: "2024-05-30T11:00:00",
    rating: 5, ulasan: "Cepat ditindaklanjuti, barang sudah diterima. Terima kasih.",
    deskripsi: "Stok kertas HVS A4 untuk pencetakan kuesioner lapangan menipis. Mohon pengadaan 20 rim.",
    riwayat: [
      { t: "2024-05-28T09:00:00", who: "u1", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-05-29T08:00:00", who: "u3", tipe: TicketEventType.STATUS, teks: "Status diubah Baru → Diproses." },
      { t: "2024-05-30T11:00:00", who: "u3", tipe: TicketEventType.STATUS, teks: "Status diubah Diproses → Selesai." },
      { t: "2024-05-30T14:00:00", who: "u1", tipe: TicketEventType.TUTUP, teks: "Pelapor mengonfirmasi & menutup tiket dengan rating 5." },
    ],
  },
  {
    kode: "TKT-2026-0301", judul: "Printer lantai 3 sering paper jam",
    kategori: "ti", prioritas: Priority.RENDAH, status: TicketStatus.TERTUNDA,
    pelapor: "u6", assignee: "u2", dibuat: "2024-05-25T10:30:00", diperbarui: "2024-05-27T09:00:00",
    deskripsi: "Printer bersama di lantai 3 macet hampir setiap kali mencetak lebih dari 10 lembar.",
    riwayat: [
      { t: "2024-05-25T10:30:00", who: "u6", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-05-27T09:00:00", who: "u2", tipe: TicketEventType.STATUS, teks: "Status diubah Diproses → Tertunda. Menunggu suku cadang roller." },
    ],
  },
  {
    kode: "TKT-2026-0298", judul: "Permohonan perbaikan kursi kerja rusak",
    kategori: "sarpras", prioritas: Priority.RENDAH, status: TicketStatus.BARU,
    pelapor: "u4", assignee: null, dibuat: "2024-06-05T08:05:00", diperbarui: "2024-06-05T08:05:00",
    deskripsi: "Hidrolik kursi kerja saya rusak sehingga tidak bisa diatur ketinggiannya.",
    riwayat: [{ t: "2024-06-05T08:05:00", who: "u4", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." }],
  },
  {
    kode: "TKT-2026-0320", judul: "Reimbursement perjalanan dinas ke Nunukan belum cair",
    kategori: "keuangan", prioritas: Priority.SEDANG, status: TicketStatus.DIPROSES,
    pelapor: "u4", assignee: "u7", dibuat: "2024-06-04T09:10:00", diperbarui: "2024-06-05T08:30:00",
    deskripsi: "SPPD perjalanan dinas ke Nunukan tanggal 20–22 Mei belum dicairkan. Mohon informasi berkas yang masih kurang agar bisa segera saya lengkapi.",
    riwayat: [
      { t: "2024-06-04T09:10:00", who: "u4", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-06-05T08:30:00", who: "u7", tipe: TicketEventType.STATUS, teks: "Status diubah Baru → Diproses. Menunggu boarding pass asli." },
    ],
  },
  {
    kode: "TKT-2026-0318", judul: "Pengajuan cuti tahunan tersangkut di approval atasan",
    kategori: "kepegawaian", prioritas: Priority.RENDAH, status: TicketStatus.SELESAI,
    pelapor: "u10", assignee: "u8", dibuat: "2024-06-02T10:20:00", diperbarui: "2024-06-03T14:00:00",
    deskripsi: "Pengajuan cuti tahunan saya di aplikasi kepegawaian sudah 3 hari belum disetujui dan statusnya masih menunggu. Apakah ada kendala?",
    riwayat: [
      { t: "2024-06-02T10:20:00", who: "u10", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-06-03T14:00:00", who: "u8", tipe: TicketEventType.STATUS, teks: "Status diubah Diproses → Selesai. Approval sudah dialihkan ke pelaksana harian." },
    ],
  },
  {
    kode: "TKT-2026-0316", judul: "Permintaan data PDRB kecamatan untuk penelitian",
    kategori: "data", prioritas: Priority.RENDAH, status: TicketStatus.BARU,
    pelapor: "u6", assignee: null, dibuat: "2024-06-05T11:05:00", diperbarui: "2024-06-05T11:05:00",
    deskripsi: "Ada permintaan dari mahasiswa untuk data PDRB tingkat kecamatan 2019–2023. Apakah data ini tersedia untuk diseminasi publik?",
    riwayat: [{ t: "2024-06-05T11:05:00", who: "u6", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." }],
  },
  {
    kode: "TKT-2026-0315", judul: "Email dinas menolak lampiran lebih dari 10 MB",
    kategori: "ti", prioritas: Priority.SEDANG, status: TicketStatus.TERTUNDA,
    pelapor: "u10", assignee: "u2", dibuat: "2024-05-30T13:15:00", diperbarui: "2024-06-01T09:00:00",
    deskripsi: "Setiap mengirim lampiran hasil scan kuesioner (sekitar 14 MB) email selalu gagal terkirim. Apakah ada batasan ukuran?",
    riwayat: [
      { t: "2024-05-30T13:15:00", who: "u10", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-06-01T09:00:00", who: "u2", tipe: TicketEventType.STATUS, teks: "Status diubah Diproses → Tertunda. Menunggu penyesuaian kuota dari pusat." },
    ],
  },
  {
    kode: "TKT-2026-0314", judul: "Permintaan akun aplikasi untuk pegawai baru",
    kategori: "aplikasi", prioritas: Priority.SEDANG, status: TicketStatus.BARU,
    pelapor: "u4", assignee: null, dibuat: "2024-06-05T09:40:00", diperbarui: "2024-06-05T09:40:00",
    deskripsi: "Mohon dibuatkan akun aplikasi internal dan email dinas untuk pegawai baru a.n. Eko Saputra yang mulai bertugas pekan ini.",
    riwayat: [{ t: "2024-06-05T09:40:00", who: "u4", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." }],
  },
  {
    kode: "TKT-2026-0308", judul: "Proyektor ruang PST mati total saat pelayanan",
    kategori: "sarpras", prioritas: Priority.TINGGI, status: TicketStatus.DITUTUP,
    pelapor: "u9", assignee: "u3", dibuat: "2024-05-27T08:30:00", diperbarui: "2024-05-28T10:00:00",
    rating: 4, ulasan: "Sudah diganti unit cadangan, pelayanan kembali normal.",
    deskripsi: "Proyektor di ruang Pelayanan Statistik Terpadu mati total dan tidak menyala sama sekali, padahal sedang ada konsumen data.",
    riwayat: [
      { t: "2024-05-27T08:30:00", who: "u9", tipe: TicketEventType.BUAT, teks: "Tiket dibuat." },
      { t: "2024-05-28T09:00:00", who: "u3", tipe: TicketEventType.STATUS, teks: "Status diubah Baru → Selesai. Unit cadangan dipasang." },
      { t: "2024-05-28T10:00:00", who: "u9", tipe: TicketEventType.TUTUP, teks: "Pelapor mengonfirmasi & menutup tiket dengan rating 4." },
    ],
  },
];

const FAQ = [
  { kategori: "ti", q: "Bagaimana cara menghubungkan komputer ke printer bersama?", tag: "Printer", populer: true,
    a: 'Buka Settings → Printers → Add Printer, lalu pilih printer dengan nama "BPS-LT{lantai}". Jika diminta kredensial, gunakan akun domain kantor Anda. Bila printer tidak muncul, pastikan komputer terhubung ke jaringan kantor (bukan tamu).' },
  { kategori: "aplikasi", q: "Bagaimana cara mengakses VPN kantor dari luar?", tag: "VPN", populer: true,
    a: "Unduh klien FortiClient dari portal internal, masukkan alamat gateway vpn.bps.go.id, lalu login dengan akun SSO BPS Anda. Aktifkan autentikasi dua faktor bila diminta. Hubungi IPDS bila otentikasi gagal berulang." },
  { kategori: "aplikasi", q: "Lupa kata sandi akun SSO BPS, harus bagaimana?", tag: "Akun", populer: false,
    a: 'Gunakan tautan "Lupa kata sandi" pada halaman login SSO. Tautan reset akan dikirim ke email dinas Anda. Jika email tidak diterima dalam 15 menit, buat tiket kategori Permintaan Aplikasi.' },
  { kategori: "sarpras", q: "Siapa yang menangani kerusakan AC atau fasilitas ruangan?", tag: "Fasilitas", populer: true,
    a: "Kerusakan sarana & prasarana ditangani oleh Subbagian Umum. Buat tiket kategori Sarana & Prasarana dengan menyertakan lokasi (lantai/ruang) dan foto bila memungkinkan agar penanganan lebih cepat." },
  { kategori: "pengadaan", q: "Berapa lama proses pengadaan barang habis pakai?", tag: "Pengadaan", populer: false,
    a: "Pengadaan barang habis pakai (ATK, kertas) umumnya diproses 2–5 hari kerja tergantung ketersediaan stok dan anggaran. Permintaan mendesak dapat diberi prioritas Tinggi disertai alasan." },
];

// Webhook events mapped from mock string ids → NotifEvent enum.
const EVENT_MAP: Record<string, NotifEvent> = {
  baru: NotifEvent.TIKET_BARU,
  status: NotifEvent.PERUBAHAN_STATUS,
  selesai: NotifEvent.TIKET_SELESAI,
  sla: NotifEvent.SLA_TERLAMPAUI,
  anon: NotifEvent.ANON_MASUK,
};

const WEBHOOKS = [
  { nama: "Bot WhatsApp Internal", url: "https://wa-gw.bps.go.id/hooks/ticket", events: ["baru", "sla"], aktif: true },
  { nama: "Relay Email Admin", url: "https://mail-relay.bps.go.id/notify", events: ["baru", "status", "selesai"], aktif: true },
  { nama: "Channel Telegram Pimpinan", url: "https://tg-bridge.kaltara.go.id/hook", events: ["sla"], aktif: false },
];

// Forum: votes/views per ticket (FORUM_META) + discussion threads (DISCUSSIONS).
const FORUM_META: Record<string, { votes: number; views: number }> = {
  "TKT-2026-0312": { votes: 14, views: 248 },
  "TKT-2026-0320": { votes: 6, views: 92 },
  "TKT-2026-0318": { votes: 9, views: 134 },
  "TKT-2026-0316": { votes: 11, views: 167 },
  "TKT-2026-0315": { votes: 8, views: 121 },
  "TKT-2026-0314": { votes: 3, views: 54 },
  "TKT-2026-0311": { votes: 5, views: 88 },
  "TKT-2026-0309": { votes: 7, views: 110 },
  "TKT-2026-0308": { votes: 6, views: 96 },
  "TKT-2026-0305": { votes: 4, views: 64 },
  "TKT-2026-0301": { votes: 5, views: 78 },
  "TKT-2026-0298": { votes: 2, views: 41 },
};

type DiscSeed = { who: string; t: string; teks: string; votes: number; solusi: boolean };
const DISCUSSIONS: Record<string, DiscSeed[]> = {
  "TKT-2026-0312": [
    { who: "u6", t: "2024-06-03T10:15:00", teks: "Saya juga mengalami ini kemarin. Ternyata sertifikat VPN saya sudah kedaluwarsa.", votes: 3, solusi: false },
    { who: "u2", t: "2024-06-03T11:00:00", teks: "Coba hapus profil FortiClient lama lalu impor ulang konfigurasi dari portal internal. Pastikan juga waktu perangkat sinkron (NTP), karena 2FA sensitif terhadap selisih waktu.", votes: 12, solusi: true },
    { who: "u1", t: "2024-06-04T09:30:00", teks: "Setelah impor ulang dan menyamakan waktu, akhirnya bisa connect. Terima kasih banyak!", votes: 4, solusi: false },
  ],
  "TKT-2026-0316": [
    { who: "u9", t: "2024-06-05T11:40:00", teks: "PDRB tingkat kecamatan tidak rutin dirilis; yang tersedia untuk publik adalah tingkat kabupaten/kota. Untuk kecamatan biasanya perlu permintaan khusus dan telaah ketersediaan.", votes: 8, solusi: true },
    { who: "u4", t: "2024-06-05T12:10:00", teks: "Betul. Arahkan pemohon mengisi formulir permintaan data di PST agar bisa ditelaah lebih lanjut.", votes: 3, solusi: false },
  ],
  "TKT-2026-0320": [
    { who: "u7", t: "2024-06-05T08:35:00", teks: "Berkas hampir lengkap, hanya kurang boarding pass asli penerbangan pulang. Mohon diserahkan ke loket keuangan agar bisa segera diproses.", votes: 5, solusi: true },
  ],
  "TKT-2026-0318": [
    { who: "u8", t: "2024-06-03T13:30:00", teks: "Approval tersangkut karena atasan langsung sedang dinas luar. Sudah saya alihkan ke pelaksana harian, mohon dicek kembali.", votes: 6, solusi: true },
  ],
  "TKT-2026-0315": [
    { who: "u1", t: "2024-05-31T08:20:00", teks: "Sebagai solusi sementara, lampiran besar bisa diunggah ke drive internal lalu kirim tautannya via email.", votes: 7, solusi: false },
  ],
  "TKT-2026-0301": [
    { who: "u1", t: "2024-05-26T08:00:00", teks: "Sementara pakai printer lantai 2 dulu ya, antreannya lebih sepi.", votes: 2, solusi: false },
  ],
};

async function main() {
  // Guard: this seeder is destructive (wipes every table) and installs a shared
  // demo password on all accounts — including SUPERADMIN/PIMPINAN. Intentional
  // for local role-demo, but must NEVER touch a real/remote DB. Refuse unless
  // running non-prod against a localhost `suaraku`/`*_dev`/`*_test` DB.
  const refusal = seedRefusalReason(process.env);
  if (refusal) {
    throw new Error(`Refusing to seed (${refusal}): destructive demo seeder. Aborting before any writes.`);
  }

  console.log("→ Reset existing data");
  await prisma.forumVote.deleteMany();
  await prisma.forumComment.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.ticketEvent.deleteMany();
  await prisma.aspirasi.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.kbArticle.deleteMany();
  await prisma.anonFeedback.deleteMany();
  await prisma.feedbackKategori.deleteMany();
  await prisma.webhook.deleteMany();
  await prisma.kategori.deleteMany();
  await prisma.user.deleteMany();
  await prisma.bidang.deleteMany();

  console.log("→ Bidang");
  const bidangBySlug = new Map<string, string>();
  for (const b of BIDANG) {
    const row = await prisma.bidang.create({ data: b });
    bidangBySlug.set(b.slug, row.id);
  }

  console.log("→ Kategori");
  const kategoriBySlug = new Map<string, string>();
  for (const k of KATEGORI) {
    const row = await prisma.kategori.create({
      data: {
        slug: k.slug,
        label: k.label,
        deskripsi: k.deskripsi,
        icon: k.icon,
        // Contoh target SLA (jam). Tiket demo lama dibuat sebelum SLA, jadi tanpa tenggat.
        slaJam: k.slaJam,
        bidangId: bidangBySlug.get(k.bidang)!,
      },
    });
    kategoriBySlug.set(k.slug, row.id);
  }

  console.log("→ Kategori Kritik & Saran");
  for (const k of FEEDBACK_KATEGORI) {
    await prisma.feedbackKategori.create({
      data: { slug: k.slug, label: k.label, icon: k.icon },
    });
  }

  console.log("→ Users (shared demo password — see DEFAULT_PASSWORD in seed.ts)");
  const passwordHash = await hashPassword(DEFAULT_PASSWORD);
  const userByKey = new Map<string, string>();
  for (const u of USERS) {
    const row = await prisma.user.create({
      data: {
        nama: u.nama,
        nip: u.nip,
        username: usernameOf(u.nama),
        passwordHash,
        roles: u.roles,
        inisial: u.inisial,
        unitKerja: u.unitKerja,
        bidangId: u.bidangSlug ? bidangBySlug.get(u.bidangSlug)! : null,
      },
    });
    userByKey.set(u.key, row.id);
  }

  console.log("→ Akun uji @ TEST_PASSWORD (prisma/test-accounts.ts)");
  for (const a of TEST_ACCOUNTS) {
    await prisma.user.create({
      data: {
        nama: a.nama,
        nip: a.nip,
        username: a.username,
        passwordHash,
        roles: a.roles,
        unitKerja: a.unitKerja,
        aktif: a.aktif,
        bidangId: a.bidangSlug ? bidangBySlug.get(a.bidangSlug)! : null,
      },
    });
  }

  console.log("→ KB articles");
  for (const f of FAQ) {
    await prisma.kbArticle.create({
      data: {
        pertanyaan: f.q,
        jawaban: f.a,
        tag: f.tag,
        populer: f.populer,
        kategoriId: kategoriBySlug.get(f.kategori)!,
      },
    });
  }

  console.log("→ Webhooks");
  for (const w of WEBHOOKS) {
    await prisma.webhook.create({
      data: {
        nama: w.nama,
        url: w.url,
        events: w.events.map((e) => EVENT_MAP[e]),
        aktif: w.aktif,
      },
    });
  }

  console.log("→ Tickets + events");
  const ticketIdByKode = new Map<string, string>();
  for (const t of TICKETS) {
    const meta = FORUM_META[t.kode];
    const created = await prisma.ticket.create({
      data: {
        kode: t.kode,
        judul: t.judul,
        deskripsi: t.deskripsi,
        prioritas: t.prioritas,
        status: t.status,
        rating: t.rating ?? null,
        ulasan: t.ulasan ?? null,
        views: meta?.views ?? 0,
        createdAt: shift(t.dibuat),
        updatedAt: shift(t.diperbarui),
        kategoriId: kategoriBySlug.get(t.kategori)!,
        pelaporId: userByKey.get(t.pelapor)!,
        assigneeId: t.assignee ? userByKey.get(t.assignee)! : null,
        events: {
          create: t.riwayat.map((r) => ({
            tipe: r.tipe,
            teks: r.teks,
            createdAt: shift(r.t),
            userId: userByKey.get(r.who)!,
          })),
        },
      },
    });
    ticketIdByKode.set(t.kode, created.id);
  }

  console.log("→ Aspirasi (forum posts, derived from FORUM_META tickets)");
  const ticketByKode = new Map(TICKETS.map((t) => [t.kode, t]));
  // Aspirasi is a separate module now: each forum thread becomes an Aspirasi post.
  const aspirasiIdByKode = new Map<string, string>();
  for (const [kode, meta] of Object.entries(FORUM_META)) {
    const t = ticketByKode.get(kode);
    if (!t) continue;
    const created = await prisma.aspirasi.create({
      data: {
        kode: kode.replace("TKT-", "ASP-"),
        judul: t.judul,
        deskripsi: t.deskripsi,
        views: meta.views,
        createdAt: shift(t.dibuat),
        updatedAt: shift(t.diperbarui),
        pelaporId: userByKey.get(t.pelapor)!,
      },
    });
    aspirasiIdByKode.set(kode, created.id);
  }

  console.log("→ Forum comments + votes");
  for (const [kode, comments] of Object.entries(DISCUSSIONS)) {
    const aspirasiId = aspirasiIdByKode.get(kode);
    if (!aspirasiId) continue;
    for (const c of comments) {
      const comment = await prisma.forumComment.create({
        data: {
          teks: c.teks,
          solusi: c.solusi,
          createdAt: shift(c.t),
          aspirasiId,
          userId: userByKey.get(c.who)!,
        },
      });
      // Synthesize `c.votes` distinct upvotes from rotating users (constraint:
      // one vote per user per comment). Cap at the number of available users.
      const voterKeys = USERS.map((u) => u.key);
      const n = Math.min(c.votes, voterKeys.length);
      for (let i = 0; i < n; i++) {
        await prisma.forumVote.create({
          data: { userId: userByKey.get(voterKeys[i])!, commentId: comment.id },
        });
      }
    }
  }

  console.log("→ Forum thread votes (per aspirasi from FORUM_META)");
  for (const [kode, meta] of Object.entries(FORUM_META)) {
    const aspirasiId = aspirasiIdByKode.get(kode);
    if (!aspirasiId) continue;
    const voterKeys = USERS.map((u) => u.key);
    const n = Math.min(meta.votes, voterKeys.length);
    for (let i = 0; i < n; i++) {
      await prisma.forumVote.create({
        data: { userId: userByKey.get(voterKeys[i])!, aspirasiId },
      });
    }
  }

  console.log("→ Anonymous feedback (zero-knowledge, date-only timestamps)");
  const anonSamples = [
    "Mohon ruang laktasi di lantai 1 dilengkapi kursi yang lebih nyaman.",
    "Saran: tambahkan dispenser air panas di pantry lantai 3.",
    "Parkir motor sering penuh sebelum jam 8, mungkin perlu penataan ulang.",
  ];
  for (const isi of anonSamples) {
    await prisma.anonFeedback.create({
      data: { isi, createdAt: dayOnly(shift("2024-06-04T00:00:00")) },
    });
  }

  console.log("→ In-app notifications (sample)");
  // Notify admin IPDS (u2) about the new VPN ticket; notify pelapor (u1) on update.
  await prisma.notification.create({
    data: {
      judul: "Tiket baru: Tidak bisa akses VPN kantor dari rumah",
      teks: "Tiket TKT-2026-0312 (Gangguan TI) menunggu peninjauan.",
      userId: userByKey.get("u2")!,
      ticketId: ticketIdByKode.get("TKT-2026-0312")!,
    },
  });
  await prisma.notification.create({
    data: {
      judul: "Status tiket diperbarui",
      teks: "TKT-2026-0312 kini berstatus Diproses.",
      dibaca: true,
      userId: userByKey.get("u1")!,
      ticketId: ticketIdByKode.get("TKT-2026-0312")!,
    },
  });

  // Summary
  const counts = {
    bidang: await prisma.bidang.count(),
    kategori: await prisma.kategori.count(),
    user: await prisma.user.count(),
    kb: await prisma.kbArticle.count(),
    webhook: await prisma.webhook.count(),
    ticket: await prisma.ticket.count(),
    ticketEvent: await prisma.ticketEvent.count(),
    aspirasi: await prisma.aspirasi.count(),
    forumComment: await prisma.forumComment.count(),
    forumVote: await prisma.forumVote.count(),
    anonFeedback: await prisma.anonFeedback.count(),
    notification: await prisma.notification.count(),
  };
  console.log("✓ Seed selesai:", counts);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
