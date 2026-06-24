import type { IconName } from "@/presentation/components/icon";
import type { Role } from "@/generated/prisma/client";

export type WalkthroughStep = {
  title: string;
  body: string;
  tip?: string;
};

export type WalkthroughTopic = {
  id: string;
  title: string;
  summary: string;
  icon: IconName;
  roles: Role[];
  steps: WalkthroughStep[];
};

export const WALKTHROUGH_TOPICS: WalkthroughTopic[] = [
  {
    id: "buat-tiket",
    title: "Membuat Tiket",
    summary: "Cara melaporkan kendala atau permintaan melalui wizard pelaporan.",
    icon: "plus",
    roles: ["PEGAWAI"],
    steps: [
      {
        title: "Buka halaman Buat Tiket",
        body: "Klik menu \"Buat Tiket\" di sidebar kiri atau tombol \"+\" di pojok atas. Anda akan masuk ke wizard pelaporan.",
        tip: "Wizard akan memandu Anda melewati tiga langkah: Kategori → Detail → Tinjau.",
      },
      {
        title: "Pilih kategori yang sesuai",
        body: "Pilih kategori yang paling mendekati kendala atau permintaan Anda. Setiap kategori ditangani oleh bidang yang berbeda. Klik kartu kategori, lalu tekan \"Lanjut\".",
        tip: "Jika ragu, pilih kategori umum terdekat — admin dapat memindahkan tiket ke bidang yang tepat.",
      },
      {
        title: "Isi detail tiket",
        body: "Masukkan judul ringkas (minimal 5 karakter), deskripsi lengkap masalah (minimal 15 karakter), pilih tingkat prioritas, dan tambahkan lokasi jika relevan. Anda juga bisa melampirkan file pendukung (PDF, foto, dll, maks. 10 MB).",
        tip: "Semakin detail deskripsi yang Anda tulis, semakin cepat tiket ditangani.",
      },
      {
        title: "Tinjau dan kirim",
        body: "Pada langkah terakhir, periksa kembali semua informasi yang Anda masukkan. Jika sudah benar, klik \"Kirim Tiket\". Anda akan diarahkan ke halaman detail tiket dengan kode unik untuk melacak perkembangan.",
        tip: "Simpan kode tiket Anda untuk memudahkan pelacakan.",
      },
    ],
  },
  {
    id: "lacak-tiket",
    title: "Melacak Tiket Saya",
    summary: "Pantau status, balasan, dan riwayat tiket yang sudah Anda buat.",
    icon: "search",
    roles: ["PEGAWAI"],
    steps: [
      {
        title: "Buka halaman Tiket Saya",
        body: "Klik menu \"Tiket Saya\" di sidebar. Anda akan melihat daftar semua tiket yang pernah Anda buat, beserta status terkininya.",
        tip: "Gunakan filter status (Terbuka / Ditangani / Selesai) untuk mempersempit tampilan.",
      },
      {
        title: "Buka detail tiket",
        body: "Klik salah satu tiket untuk melihat detailnya: judul, deskripsi, prioritas, kategori, serta seluruh riwayat percakapan antara Anda dan petugas penanganan.",
      },
      {
        title: "Pantau status dan balasan",
        body: "Status tiket diperbarui secara real-time. Jika petugas membalas atau menutup tiket, riwayat tersebut akan muncul di lini waktu. Anda dapat membalas untuk menambahkan informasi atau konfirmasi penyelesaian.",
        tip: "Tiket dengan status \"Ditangani\" sedang diproses oleh petugas — tidak perlu membuat tiket baru.",
      },
    ],
  },
  {
    id: "kritik-saran-anonim",
    title: "Ide dan Masukan Anonim",
    summary: "Sampaikan masukan secara rahasia tanpa identitas Anda terekam sama sekali.",
    icon: "shield",
    roles: ["PEGAWAI"],
    steps: [
      {
        title: "Buka saluran Ide dan Masukan",
        body: "Klik menu \"Ide dan Masukan\" di sidebar. Halaman ini dirancang khusus sebagai saluran zero-knowledge — tidak ada data pengguna, alamat IP, atau perangkat yang dikaitkan dengan kiriman Anda.",
        tip: "Berbeda dengan tiket biasa, ide dan masukan tidak memerlukan login yang dikaitkan ke pesan Anda.",
      },
      {
        title: "Tulis dan kirim masukan",
        body: "Tulis kritik, saran, atau masukan Anda secara bebas. Pilih kategori topik jika tersedia, lalu klik \"Kirim\". Kiriman Anda akan diterima oleh Superadmin tanpa jejak identitas.",
        tip: "Waktu pengiriman dibulatkan ke hari untuk menjaga anonimitas lebih lanjut.",
      },
      {
        title: "Setelah mengirim",
        body: "Setelah terkirim, Anda tidak dapat melacak atau mengedit kiriman — ini adalah by design untuk menjamin anonimitas penuh. Superadmin akan meninjau dan menindaklanjuti masukan secara internal.",
      },
    ],
  },
  {
    id: "tangani-kotak-masuk",
    title: "Menangani Kotak Masuk",
    summary: "Tinjau tiket masuk, tugaskan petugas, balas, dan selesaikan tiket.",
    icon: "inbox",
    roles: ["ADMIN", "SUPERADMIN", "PIMPINAN"],
    steps: [
      {
        title: "Buka Kotak Masuk",
        body: "Klik menu \"Kotak Masuk\" di sidebar. Anda akan melihat semua tiket yang masuk ke bidang Anda (untuk Admin) atau semua tiket lintas bidang (untuk Superadmin dan Pimpinan).",
        tip: "Gunakan filter Status dan Prioritas untuk fokus pada tiket yang paling mendesak.",
      },
      {
        title: "Tugaskan tiket ke petugas",
        body: "Buka detail tiket, lalu klik tombol \"Tugaskan\" di panel kanan. Pilih petugas yang akan menangani tiket tersebut. Status tiket akan berubah menjadi \"Ditangani\" secara otomatis.",
      },
      {
        title: "Balas dan komunikasi",
        body: "Gunakan kotak balasan di bawah lini waktu untuk berkomunikasi dengan pelapor. Tambahkan informasi perkembangan, minta detail tambahan, atau sampaikan solusi yang ditemukan.",
      },
      {
        title: "Tutup tiket",
        body: "Setelah masalah terselesaikan, klik tombol \"Tutup Tiket\" di panel detail. Tiket akan ditandai sebagai selesai dan pelapor dapat memberikan penilaian kepuasan.",
        tip: "Jangan menutup tiket sebelum masalah benar-benar terselesaikan — pelapor dapat membuka kembali tiket jika diperlukan.",
      },
    ],
  },
  {
    id: "kelola-kategori",
    title: "Mengelola Kategori",
    summary: "Tambah, ubah, dan nonaktifkan kategori tiket di seluruh bidang.",
    icon: "tag",
    roles: ["SUPERADMIN"],
    steps: [
      {
        title: "Buka halaman Kategori",
        body: "Klik menu \"Kategori\" di sidebar. Anda akan melihat tabel semua kategori tiket yang tersedia, beserta bidang penanganan dan status aktif/nonaktifnya.",
      },
      {
        title: "Tambah kategori baru",
        body: "Klik tombol \"Tambah Kategori\" di pojok kanan atas. Isi label, deskripsi, ikon, warna, dan pilih bidang yang bertanggung jawab. Kategori baru akan langsung tersedia untuk pelapor.",
      },
      {
        title: "Edit atau nonaktifkan kategori",
        body: "Klik ikon edit di baris kategori untuk mengubah detailnya. Untuk menonaktifkan (tanpa menghapus), gunakan toggle Status — kategori nonaktif tidak akan muncul di pilihan pelapor.",
        tip: "Nonaktifkan kategori lama daripada menghapusnya agar tiket lama tetap memiliki referensi kategori.",
      },
    ],
  },
  {
    id: "manajemen-pengguna",
    title: "Manajemen Pengguna",
    summary: "Tambah akun karyawan, atur peran, dan kelola akses ke sistem.",
    icon: "users",
    roles: ["SUPERADMIN"],
    steps: [
      {
        title: "Buka halaman Pengguna",
        body: "Klik menu \"Pengguna\" di sidebar. Tabel menampilkan seluruh akun yang terdaftar beserta peran, bidang, dan status akun masing-masing.",
      },
      {
        title: "Tambah pengguna baru",
        body: "Klik tombol \"Tambah Pengguna\". Isi nama lengkap, NIP, username, kata sandi awal, pilih peran (Pegawai / Admin / Pimpinan), dan untuk Admin pilih bidang yang dikelola.",
        tip: "Sampaikan kata sandi awal ke pengguna baru secara aman — mereka dianjurkan mengganti kata sandi setelah login pertama.",
      },
      {
        title: "Ubah peran atau bidang",
        body: "Klik tombol edit di baris pengguna untuk mengubah peran atau bidang penugasan. Perubahan berlaku segera pada sesi berikutnya pengguna tersebut.",
      },
    ],
  },
  {
    id: "baca-analitik",
    title: "Membaca Analitik",
    summary: "Pantau kinerja layanan, tren tiket, dan kepuasan pengguna.",
    icon: "chart",
    roles: ["SUPERADMIN", "PIMPINAN"],
    steps: [
      {
        title: "Buka halaman Analitik",
        body: "Klik menu \"Analitik\" di sidebar. Dashboard menampilkan KPI utama: total tiket, tiket terbuka, tingkat penyelesaian, dan skor kepuasan rata-rata.",
      },
      {
        title: "Baca grafik tren",
        body: "Lihat grafik batang untuk tren volume tiket per minggu/bulan, dan diagram donat untuk distribusi status. Gunakan ini untuk mengidentifikasi periode puncak dan mengalokasikan sumber daya.",
        tip: "Klik kartu KPI untuk memfilter tampilan data ke segmen tertentu.",
      },
      {
        title: "Analisis per bidang",
        body: "Gulir ke bawah untuk melihat rincian kinerja per bidang: jumlah tiket masuk vs. selesai, waktu rata-rata penyelesaian, dan skor kepuasan. Gunakan data ini untuk evaluasi berkala.",
      },
    ],
  },
  {
    id: "tinjau-kritik-saran",
    title: "Meninjau Ide dan Masukan",
    summary: "Baca dan tindaklanjuti masukan anonim dari seluruh karyawan.",
    icon: "shield",
    roles: ["SUPERADMIN"],
    steps: [
      {
        title: "Buka halaman Ide dan Masukan",
        body: "Klik menu \"Ide dan Masukan\" di sidebar. Sebagai Superadmin, Anda melihat tampilan tinjauan — bukan formulir pengiriman — berisi semua masukan yang masuk.",
      },
      {
        title: "Baca dan filter masukan",
        body: "Masukan ditampilkan dengan timestamp (dibulatkan ke hari) tanpa identitas pengirim. Gunakan filter kategori atau rentang waktu untuk mempersempit masukan yang perlu ditindaklanjuti.",
        tip: "Ingat: data ini benar-benar anonim. Jangan mencoba mengidentifikasi pengirim dari konteks pesan.",
      },
      {
        title: "Tindaklanjut internal",
        body: "Tandai masukan yang sudah ditindaklanjuti menggunakan tombol aksi yang tersedia. Tindak lanjut dilakukan di luar sistem (rapat, kebijakan baru, dll) — Suaraku hanya menjadi saluran penyampaian.",
      },
    ],
  },
];

export function topicsForRole(role: Role): WalkthroughTopic[] {
  return WALKTHROUGH_TOPICS.filter((t) => t.roles.includes(role));
}
