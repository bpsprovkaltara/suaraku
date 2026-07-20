export default function FaqPage() {
  return (
    <main style={{ maxWidth: 640, margin: "48px auto", padding: 24, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>FAQ Suaraku</h1>
      <p style={{ color: "#555", lineHeight: 1.5, marginBottom: 16 }}>
        Halaman FAQ publik. Setelah login, panduan lengkap tersedia di{" "}
        <strong>Basis Pengetahuan</strong>.
      </p>
      <ul style={{ lineHeight: 1.7, color: "#333" }}>
        <li>Bagaimana membuat tiket? Login → Buat Tiket.</li>
        <li>Bagaimana menutup tiket? Buka tiket berstatus Selesai → berikan penilaian.</li>
        <li>Kritik & saran anonim? Menu Ide dan Masukan (setelah login, tanpa identitas tersimpan).</li>
      </ul>
      <p style={{ marginTop: 24 }}>
        <a href="/login">Masuk ke Suaraku</a>
      </p>
    </main>
  );
}
