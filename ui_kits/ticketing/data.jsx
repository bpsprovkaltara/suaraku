// data.jsx — BPS Kaltara Ticketing Hub · shared icons, mock data, helpers
// Exports onto window: TIcon, TICKET_STATUS, PRIORITY, CATEGORIES, BIDANG,
//                      TICKETS, USERS, FAQ, formatDate, formatRelative

/* ----------------------------------------------------------------
   ICONS — Lucide paths, 2px stroke, 24 grid (brand icon system)
   ---------------------------------------------------------------- */
const T_ICON_PATHS = {
  home: <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
  ticket: <><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></>,
  plus: <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  search: <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></>,
  inbox: <><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></>,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>,
  message: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
  shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
  users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
  tag: <><path d="M20.59 13.41 13.42 20.6a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></>,
  chart: <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
  bell: <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>,
  check: <polyline points="20 6 9 17 4 12"/>,
  checkCircle: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></>,
  clock: <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
  alert: <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
  monitor: <><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></>,
  package: <><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></>,
  building: <><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></>,
  wifi: <><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></>,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
  paperclip: <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>,
  send: <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>,
  chevronRight: <polyline points="9 18 15 12 9 6"/>,
  chevronLeft: <polyline points="15 18 9 12 15 6"/>,
  chevronDown: <polyline points="6 9 12 15 18 9"/>,
  arrowLeft: <><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>,
  x: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
  filter: <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>,
  eyeOff: <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>,
  lock: <><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  user: <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
  moreH: <><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></>,
  trending: <><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></>,
  edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></>,
  trash: <><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>,
  logOut: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
  fileText: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></>,
  helpCircle: <><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
  mapPin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
  wallet: <><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></>,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>,
  database: <><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
  caretUp: <polyline points="18 15 12 9 6 15"/>,
  messageCircle: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>,
  award: <><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></>,
};

function TIcon({ name, size = 18, strokeWidth = 2, className = '', style = {} }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {T_ICON_PATHS[name] || null}
    </svg>
  );
}

/* ----------------------------------------------------------------
   STATUS & PRIORITY config (ticket lifecycle)
   ---------------------------------------------------------------- */
const TICKET_STATUS = {
  baru:       { label: 'Baru',        color: 'amber',   hsl: '35 93% 54%',  dot: 'amber',   desc: 'Menunggu ditinjau admin' },
  diproses:   { label: 'Diproses',    color: 'info',    hsl: '214 89% 45%', dot: 'info',    desc: 'Sedang dikerjakan' },
  tertunda:   { label: 'Tertunda',    color: 'slate',   hsl: '215 16% 47%', dot: 'slate',   desc: 'Menunggu informasi tambahan' },
  selesai:    { label: 'Selesai',     color: 'emerald', hsl: '160 84% 39%', dot: 'emerald', desc: 'Terselesaikan, menunggu konfirmasi' },
  ditutup:    { label: 'Ditutup',     color: 'navy',    hsl: '215 32% 38%', dot: 'navy',    desc: 'Selesai & dikonfirmasi pelapor' },
};
const PRIORITY = {
  rendah:  { label: 'Rendah',  hsl: '215 16% 47%' },
  sedang:  { label: 'Sedang',  hsl: '214 89% 45%' },
  tinggi:  { label: 'Tinggi',  hsl: '32 95% 44%' },
  kritis:  { label: 'Kritis',  hsl: '0 72% 51%' },
};

/* ----------------------------------------------------------------
   BIDANG (handling units) + CATEGORIES
   ---------------------------------------------------------------- */
const BIDANG = {
  ipds:        { label: 'IPDS', full: 'Integrasi Pengolahan & Diseminasi Statistik', color: '214 89% 45%' },
  umum:        { label: 'Umum', full: 'Subbagian Umum', color: '32 95% 44%' },
  keuangan:    { label: 'Keuangan', full: 'Subbagian Keuangan', color: '160 84% 33%' },
  kepegawaian: { label: 'Kepegawaian', full: 'Subbagian Kepegawaian & Hukum', color: '262 72% 52%' },
  layanan:     { label: 'Layanan', full: 'Pelayanan Statistik Terpadu (PST)', color: '330 72% 50%' },
};
const CATEGORIES = [
  { id: 'ti',          label: 'Gangguan TI',          bidang: 'ipds',        icon: 'monitor',  desc: 'Perangkat, jaringan, sistem internal' },
  { id: 'aplikasi',    label: 'Permintaan Aplikasi',  bidang: 'ipds',        icon: 'wifi',     desc: 'Akun, akses, pengembangan aplikasi' },
  { id: 'pengadaan',   label: 'Pengadaan',            bidang: 'umum',        icon: 'package',  desc: 'Permintaan barang & jasa' },
  { id: 'sarpras',     label: 'Sarana & Prasarana',   bidang: 'umum',        icon: 'building', desc: 'Gedung, ruang, fasilitas kantor' },
  { id: 'keuangan',    label: 'Keuangan & SPPD',      bidang: 'keuangan',    icon: 'wallet',   desc: 'Perjalanan dinas, reimbursement, honor' },
  { id: 'kepegawaian', label: 'Cuti & Kepegawaian',   bidang: 'kepegawaian', icon: 'calendar', desc: 'Cuti, mutasi, SK, administrasi pegawai' },
  { id: 'data',        label: 'Permintaan Data',      bidang: 'layanan',     icon: 'database', desc: 'Layanan data statistik & rekomendasi' },
];
const catById = (id) => CATEGORIES.find(c => c.id === id);

/* ----------------------------------------------------------------
   USERS (pegawai + admin)
   ---------------------------------------------------------------- */
const USERS = [
  { id: 'u1', nama: 'Ahmad Suhardi',     nip: '19850312', role: 'pegawai',    bidang: 'Statistik Sosial', inisial: 'AS' },
  { id: 'u2', nama: 'Dewi Lestari',      nip: '19900521', role: 'admin',      bidang: 'ipds',  inisial: 'DL' },
  { id: 'u3', nama: 'Bayu Pratama',      nip: '19880714', role: 'admin',      bidang: 'umum',  inisial: 'BP' },
  { id: 'u4', nama: 'Siti Nurhaliza',    nip: '19920908', role: 'pegawai',    bidang: 'Neraca Wilayah', inisial: 'SN' },
  { id: 'u5', nama: 'Rizky Maulana',     nip: '19830101', role: 'superadmin', bidang: 'Bagian Umum', inisial: 'RM' },
  { id: 'u6', nama: 'Putri Andini',      nip: '19950317', role: 'pegawai',    bidang: 'Distribusi', inisial: 'PA' },
  { id: 'u7', nama: 'Indah Permata',     nip: '19910204', role: 'admin',      bidang: 'keuangan', inisial: 'IP' },
  { id: 'u8', nama: 'Fajar Nugroho',     nip: '19870630', role: 'admin',      bidang: 'kepegawaian', inisial: 'FN' },
  { id: 'u9', nama: 'Lia Marlina',       nip: '19930812', role: 'admin',      bidang: 'layanan', inisial: 'LM' },
  { id: 'u10', nama: 'Eko Saputra',      nip: '19960125', role: 'pegawai',    bidang: 'Statistik Produksi', inisial: 'ES' },
];
const userById = (id) => USERS.find(u => u.id === id);

/* ----------------------------------------------------------------
   TICKETS — realistic BPS internal examples
   ---------------------------------------------------------------- */
const TICKETS = [
  {
    id: 'TKT-2024-0312', judul: 'Tidak bisa akses VPN kantor dari rumah',
    kategori: 'ti', prioritas: 'tinggi', status: 'diproses',
    pelapor: 'u1', assignee: 'u2', dibuat: '2024-06-03T08:14:00', diperbarui: '2024-06-04T10:02:00',
    deskripsi: 'Sejak kemarin sore koneksi VPN selalu gagal dengan error "authentication failed", padahal kredensial sudah benar. Saya perlu akses ke server pengolahan untuk menyelesaikan tabulasi Susenas.',
    riwayat: [
      { t: '2024-06-03T08:14:00', who: 'u1', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-06-03T09:30:00', who: 'u2', tipe: 'status', teks: 'Status diubah Baru → Diproses.' },
      { t: '2024-06-03T09:32:00', who: 'u2', tipe: 'komentar', teks: 'Sedang kami periksa di sisi server otentikasi. Mohon coba lagi dalam 1 jam.' },
      { t: '2024-06-04T10:02:00', who: 'u1', tipe: 'komentar', teks: 'Masih belum bisa, error-nya sama.' },
    ],
  },
  {
    id: 'TKT-2024-0311', judul: 'Permintaan akun akses aplikasi Bridging SIPD',
    kategori: 'aplikasi', prioritas: 'sedang', status: 'baru',
    pelapor: 'u4', assignee: null, dibuat: '2024-06-04T13:40:00', diperbarui: '2024-06-04T13:40:00',
    deskripsi: 'Mohon dibuatkan akun untuk mengakses aplikasi Bridging SIPD atas nama saya, untuk keperluan penyusunan PDRB triwulanan.',
    riwayat: [{ t: '2024-06-04T13:40:00', who: 'u4', tipe: 'buat', teks: 'Tiket dibuat.' }],
  },
  {
    id: 'TKT-2024-0309', judul: 'AC ruang rapat lantai 2 tidak dingin',
    kategori: 'sarpras', prioritas: 'sedang', status: 'selesai', kbId: 'f4',
    pelapor: 'u6', assignee: 'u3', dibuat: '2024-06-01T07:50:00', diperbarui: '2024-06-02T15:20:00',
    deskripsi: 'AC di ruang rapat besar lantai 2 hanya mengeluarkan angin tanpa pendinginan. Mengganggu kegiatan rapat koordinasi.',
    riwayat: [
      { t: '2024-06-01T07:50:00', who: 'u6', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-06-01T10:00:00', who: 'u3', tipe: 'status', teks: 'Status diubah Baru → Diproses.' },
      { t: '2024-06-02T15:20:00', who: 'u3', tipe: 'status', teks: 'Status diubah Diproses → Selesai. Teknisi sudah mengisi freon.' },
    ],
  },
  {
    id: 'TKT-2024-0305', judul: 'Pengadaan kertas HVS A4 untuk pencetakan kuesioner',
    kategori: 'pengadaan', prioritas: 'rendah', status: 'ditutup', kbId: 'f5',
    pelapor: 'u1', assignee: 'u3', dibuat: '2024-05-28T09:00:00', diperbarui: '2024-05-30T11:00:00',
    rating: 5, ulasan: 'Cepat ditindaklanjuti, barang sudah diterima. Terima kasih.',
    deskripsi: 'Stok kertas HVS A4 untuk pencetakan kuesioner lapangan menipis. Mohon pengadaan 20 rim.',
    riwayat: [
      { t: '2024-05-28T09:00:00', who: 'u1', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-05-29T08:00:00', who: 'u3', tipe: 'status', teks: 'Status diubah Baru → Diproses.' },
      { t: '2024-05-30T11:00:00', who: 'u3', tipe: 'status', teks: 'Status diubah Diproses → Selesai.' },
      { t: '2024-05-30T14:00:00', who: 'u1', tipe: 'tutup', teks: 'Pelapor mengonfirmasi & menutup tiket dengan rating 5.' },
    ],
  },
  {
    id: 'TKT-2024-0301', judul: 'Printer lantai 3 sering paper jam',
    kategori: 'ti', prioritas: 'rendah', status: 'tertunda',
    pelapor: 'u6', assignee: 'u2', dibuat: '2024-05-25T10:30:00', diperbarui: '2024-05-27T09:00:00',
    deskripsi: 'Printer bersama di lantai 3 macet hampir setiap kali mencetak lebih dari 10 lembar.',
    riwayat: [
      { t: '2024-05-25T10:30:00', who: 'u6', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-05-27T09:00:00', who: 'u2', tipe: 'status', teks: 'Status diubah Diproses → Tertunda. Menunggu suku cadang roller.' },
    ],
  },
  {
    id: 'TKT-2024-0298', judul: 'Permohonan perbaikan kursi kerja rusak',
    kategori: 'sarpras', prioritas: 'rendah', status: 'baru',
    pelapor: 'u4', assignee: null, dibuat: '2024-06-05T08:05:00', diperbarui: '2024-06-05T08:05:00',
    deskripsi: 'Hidrolik kursi kerja saya rusak sehingga tidak bisa diatur ketinggiannya.',
    riwayat: [{ t: '2024-06-05T08:05:00', who: 'u4', tipe: 'buat', teks: 'Tiket dibuat.' }],
  },
  {
    id: 'TKT-2024-0320', judul: 'Reimbursement perjalanan dinas ke Nunukan belum cair',
    kategori: 'keuangan', prioritas: 'sedang', status: 'diproses',
    pelapor: 'u4', assignee: 'u7', dibuat: '2024-06-04T09:10:00', diperbarui: '2024-06-05T08:30:00',
    deskripsi: 'SPPD perjalanan dinas ke Nunukan tanggal 20–22 Mei belum dicairkan. Mohon informasi berkas yang masih kurang agar bisa segera saya lengkapi.',
    riwayat: [
      { t: '2024-06-04T09:10:00', who: 'u4', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-06-05T08:30:00', who: 'u7', tipe: 'status', teks: 'Status diubah Baru → Diproses. Menunggu boarding pass asli.' },
    ],
  },
  {
    id: 'TKT-2024-0318', judul: 'Pengajuan cuti tahunan tersangkut di approval atasan',
    kategori: 'kepegawaian', prioritas: 'rendah', status: 'selesai',
    pelapor: 'u10', assignee: 'u8', dibuat: '2024-06-02T10:20:00', diperbarui: '2024-06-03T14:00:00',
    deskripsi: 'Pengajuan cuti tahunan saya di aplikasi kepegawaian sudah 3 hari belum disetujui dan statusnya masih menunggu. Apakah ada kendala?',
    riwayat: [
      { t: '2024-06-02T10:20:00', who: 'u10', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-06-03T14:00:00', who: 'u8', tipe: 'status', teks: 'Status diubah Diproses → Selesai. Approval sudah dialihkan ke pelaksana harian.' },
    ],
  },
  {
    id: 'TKT-2024-0316', judul: 'Permintaan data PDRB kecamatan untuk penelitian',
    kategori: 'data', prioritas: 'rendah', status: 'baru',
    pelapor: 'u6', assignee: null, dibuat: '2024-06-05T11:05:00', diperbarui: '2024-06-05T11:05:00',
    deskripsi: 'Ada permintaan dari mahasiswa untuk data PDRB tingkat kecamatan 2019–2023. Apakah data ini tersedia untuk diseminasi publik?',
    riwayat: [{ t: '2024-06-05T11:05:00', who: 'u6', tipe: 'buat', teks: 'Tiket dibuat.' }],
  },
  {
    id: 'TKT-2024-0315', judul: 'Email dinas menolak lampiran lebih dari 10 MB',
    kategori: 'ti', prioritas: 'sedang', status: 'tertunda',
    pelapor: 'u10', assignee: 'u2', dibuat: '2024-05-30T13:15:00', diperbarui: '2024-06-01T09:00:00',
    deskripsi: 'Setiap mengirim lampiran hasil scan kuesioner (sekitar 14 MB) email selalu gagal terkirim. Apakah ada batasan ukuran?',
    riwayat: [
      { t: '2024-05-30T13:15:00', who: 'u10', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-06-01T09:00:00', who: 'u2', tipe: 'status', teks: 'Status diubah Diproses → Tertunda. Menunggu penyesuaian kuota dari pusat.' },
    ],
  },
  {
    id: 'TKT-2024-0314', judul: 'Permintaan akun aplikasi untuk pegawai baru',
    kategori: 'aplikasi', prioritas: 'sedang', status: 'baru',
    pelapor: 'u4', assignee: null, dibuat: '2024-06-05T09:40:00', diperbarui: '2024-06-05T09:40:00',
    deskripsi: 'Mohon dibuatkan akun aplikasi internal dan email dinas untuk pegawai baru a.n. Eko Saputra yang mulai bertugas pekan ini.',
    riwayat: [{ t: '2024-06-05T09:40:00', who: 'u4', tipe: 'buat', teks: 'Tiket dibuat.' }],
  },
  {
    id: 'TKT-2024-0308', judul: 'Proyektor ruang PST mati total saat pelayanan',
    kategori: 'sarpras', prioritas: 'tinggi', status: 'ditutup', kbId: 'f4',
    pelapor: 'u9', assignee: 'u3', dibuat: '2024-05-27T08:30:00', diperbarui: '2024-05-28T10:00:00',
    rating: 4, ulasan: 'Sudah diganti unit cadangan, pelayanan kembali normal.',
    deskripsi: 'Proyektor di ruang Pelayanan Statistik Terpadu mati total dan tidak menyala sama sekali, padahal sedang ada konsumen data.',
    riwayat: [
      { t: '2024-05-27T08:30:00', who: 'u9', tipe: 'buat', teks: 'Tiket dibuat.' },
      { t: '2024-05-28T09:00:00', who: 'u3', tipe: 'status', teks: 'Status diubah Baru → Selesai. Unit cadangan dipasang.' },
      { t: '2024-05-28T10:00:00', who: 'u9', tipe: 'tutup', teks: 'Pelapor mengonfirmasi & menutup tiket dengan rating 4.' },
    ],
  },
];

/* ----------------------------------------------------------------
   FAQ / Knowledge Base
   ---------------------------------------------------------------- */
const FAQ = [
  { id: 'f1', kategori: 'ti', q: 'Bagaimana cara menghubungkan komputer ke printer bersama?', tag: 'Printer',
    a: 'Buka Settings → Printers → Add Printer, lalu pilih printer dengan nama "BPS-LT{lantai}". Jika diminta kredensial, gunakan akun domain kantor Anda. Bila printer tidak muncul, pastikan komputer terhubung ke jaringan kantor (bukan tamu).', populer: true },
  { id: 'f2', kategori: 'aplikasi', q: 'Bagaimana cara mengakses VPN kantor dari luar?', tag: 'VPN',
    a: 'Unduh klien FortiClient dari portal internal, masukkan alamat gateway vpn.bps.go.id, lalu login dengan akun SSO BPS Anda. Aktifkan autentikasi dua faktor bila diminta. Hubungi IPDS bila otentikasi gagal berulang.', populer: true },
  { id: 'f3', kategori: 'aplikasi', q: 'Lupa kata sandi akun SSO BPS, harus bagaimana?', tag: 'Akun',
    a: 'Gunakan tautan "Lupa kata sandi" pada halaman login SSO. Tautan reset akan dikirim ke email dinas Anda. Jika email tidak diterima dalam 15 menit, buat tiket kategori Permintaan Aplikasi.', populer: false },
  { id: 'f4', kategori: 'sarpras', q: 'Siapa yang menangani kerusakan AC atau fasilitas ruangan?', tag: 'Fasilitas',
    a: 'Kerusakan sarana & prasarana ditangani oleh Subbagian Umum. Buat tiket kategori Sarana & Prasarana dengan menyertakan lokasi (lantai/ruang) dan foto bila memungkinkan agar penanganan lebih cepat.', populer: true },
  { id: 'f5', kategori: 'pengadaan', q: 'Berapa lama proses pengadaan barang habis pakai?', tag: 'Pengadaan',
    a: 'Pengadaan barang habis pakai (ATK, kertas) umumnya diproses 2–5 hari kerja tergantung ketersediaan stok dan anggaran. Permintaan mendesak dapat diberi prioritas Tinggi disertai alasan.', populer: false },
];

/* ----------------------------------------------------------------
   Analytics aggregates (Dashboard Pimpinan) — representative figures
   ---------------------------------------------------------------- */
const ANALYTICS = {
  ringkasan: { total: 1240, totalDelta: '+8% dari kuartal lalu', selesaiPct: 96, avgHari: 1.8, avgDelta: '−0,3 hari', kepuasan: 4.6 },
  bulanan: [
    { bln: 'Okt', masuk: 168, selesai: 161 },
    { bln: 'Nov', masuk: 195, selesai: 188 },
    { bln: 'Des', masuk: 142, selesai: 139 },
    { bln: 'Jan', masuk: 210, selesai: 201 },
    { bln: 'Feb', masuk: 188, selesai: 182 },
    { bln: 'Mar', masuk: 142, selesai: 134 },
  ],
  kategori: [
    { id: 'ti', count: 486 },
    { id: 'aplikasi', count: 312 },
    { id: 'sarpras', count: 268 },
    { id: 'pengadaan', count: 174 },
  ],
  admin: [
    { id: 'u2', tiket: 612, avgHari: 1.4, rating: 4.7 },
    { id: 'u3', tiket: 548, avgHari: 2.2, rating: 4.5 },
  ],
  kepuasan: [ { star: 5, n: 548 }, { star: 4, n: 286 }, { star: 3, n: 72 }, { star: 2, n: 20 }, { star: 1, n: 9 } ],
  status: [
    { k: 'Selesai & Ditutup', hsl: '160 84% 39%', n: 1190 },
    { k: 'Diproses', hsl: '214 89% 45%', n: 32 },
    { k: 'Baru', hsl: '35 93% 54%', n: 14 },
    { k: 'Tertunda', hsl: '215 16% 47%', n: 4 },
  ],
};

/* ----------------------------------------------------------------
   Notification channels & webhooks (Super Admin)
   ---------------------------------------------------------------- */
const NOTIF_EVENTS = [
  { id: 'baru', label: 'Tiket baru masuk', desc: 'Saat pegawai membuat tiket baru' },
  { id: 'status', label: 'Perubahan status', desc: 'Setiap kali status tiket berubah' },
  { id: 'selesai', label: 'Tiket selesai', desc: 'Saat admin menyelesaikan tiket' },
  { id: 'sla', label: 'SLA terlampaui', desc: 'Tiket melewati batas waktu penanganan' },
  { id: 'anon', label: 'Kritik & saran masuk', desc: 'Masukan anonim baru diterima' },
];
const WEBHOOKS = [
  { id: 'w1', nama: 'Bot WhatsApp Internal', url: 'https://wa-gw.bps.go.id/hooks/ticket', events: ['baru', 'sla'], aktif: true },
  { id: 'w2', nama: 'Relay Email Admin', url: 'https://mail-relay.bps.go.id/notify', events: ['baru', 'status', 'selesai'], aktif: true },
  { id: 'w3', nama: 'Channel Telegram Pimpinan', url: 'https://tg-bridge.kaltara.go.id/hook', events: ['sla'], aktif: false },
];

/* ----------------------------------------------------------------
   Community forum — votes/views meta + discussion threads
   ---------------------------------------------------------------- */
const FORUM_META = {
  'TKT-2024-0312': { votes: 14, views: 248 },
  'TKT-2024-0320': { votes: 6,  views: 92 },
  'TKT-2024-0318': { votes: 9,  views: 134 },
  'TKT-2024-0316': { votes: 11, views: 167 },
  'TKT-2024-0315': { votes: 8,  views: 121 },
  'TKT-2024-0314': { votes: 3,  views: 54 },
  'TKT-2024-0311': { votes: 5,  views: 88 },
  'TKT-2024-0309': { votes: 7,  views: 110 },
  'TKT-2024-0308': { votes: 6,  views: 96 },
  'TKT-2024-0305': { votes: 4,  views: 64 },
  'TKT-2024-0301': { votes: 5,  views: 78 },
  'TKT-2024-0298': { votes: 2,  views: 41 },
};
const DISCUSSIONS = {
  'TKT-2024-0312': [
    { id: 'c1', who: 'u6',  t: '2024-06-03T10:15:00', teks: 'Saya juga mengalami ini kemarin. Ternyata sertifikat VPN saya sudah kedaluwarsa.', votes: 3, solusi: false },
    { id: 'c2', who: 'u2',  t: '2024-06-03T11:00:00', teks: 'Coba hapus profil FortiClient lama lalu impor ulang konfigurasi dari portal internal. Pastikan juga waktu perangkat sinkron (NTP), karena 2FA sensitif terhadap selisih waktu.', votes: 12, solusi: true },
    { id: 'c3', who: 'u1',  t: '2024-06-04T09:30:00', teks: 'Setelah impor ulang dan menyamakan waktu, akhirnya bisa connect. Terima kasih banyak!', votes: 4, solusi: false },
  ],
  'TKT-2024-0316': [
    { id: 'c1', who: 'u9',  t: '2024-06-05T11:40:00', teks: 'PDRB tingkat kecamatan tidak rutin dirilis; yang tersedia untuk publik adalah tingkat kabupaten/kota. Untuk kecamatan biasanya perlu permintaan khusus dan telaah ketersediaan.', votes: 8, solusi: true },
    { id: 'c2', who: 'u4',  t: '2024-06-05T12:10:00', teks: 'Betul. Arahkan pemohon mengisi formulir permintaan data di PST agar bisa ditelaah lebih lanjut.', votes: 3, solusi: false },
  ],
  'TKT-2024-0320': [
    { id: 'c1', who: 'u7',  t: '2024-06-05T08:35:00', teks: 'Berkas hampir lengkap, hanya kurang boarding pass asli penerbangan pulang. Mohon diserahkan ke loket keuangan agar bisa segera diproses.', votes: 5, solusi: true },
  ],
  'TKT-2024-0318': [
    { id: 'c1', who: 'u8',  t: '2024-06-03T13:30:00', teks: 'Approval tersangkut karena atasan langsung sedang dinas luar. Sudah saya alihkan ke pelaksana harian, mohon dicek kembali.', votes: 6, solusi: true },
  ],
  'TKT-2024-0315': [
    { id: 'c1', who: 'u1',  t: '2024-05-31T08:20:00', teks: 'Sebagai solusi sementara, lampiran besar bisa diunggah ke drive internal lalu kirim tautannya via email.', votes: 7, solusi: false },
  ],
  'TKT-2024-0301': [
    { id: 'c1', who: 'u1',  t: '2024-05-26T08:00:00', teks: 'Sementara pakai printer lantai 2 dulu ya, antreannya lebih sepi.', votes: 2, solusi: false },
  ],
};

/* ----------------------------------------------------------------
   Helpers
   ---------------------------------------------------------------- */
const _BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function formatDate(iso, withTime = false) {
  const d = new Date(iso);
  const base = `${d.getDate()} ${_BULAN[d.getMonth()]} ${d.getFullYear()}`;
  if (!withTime) return base;
  const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
  return `${base} · ${hh}.${mm}`;
}
function formatRelative(iso) {
  const diff = (new Date('2024-06-05T12:00:00') - new Date(iso)) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} menit lalu`;
  if (diff < 86400) return `${Math.round(diff / 3600)} jam lalu`;
  const days = Math.round(diff / 86400);
  if (days < 30) return `${days} hari lalu`;
  return formatDate(iso);
}

Object.assign(window, {
  TIcon, TICKET_STATUS, PRIORITY, CATEGORIES, BIDANG, TICKETS, USERS, FAQ,
  ANALYTICS, NOTIF_EVENTS, WEBHOOKS, FORUM_META, DISCUSSIONS,
  formatDate, formatRelative, catById, userById,
});
