export default function LacakPage() {
  return (
    <main style={{ maxWidth: 560, margin: "48px auto", padding: 24, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Lacak Tiket</h1>
      <p style={{ color: "#555", lineHeight: 1.5 }}>
        Fitur pelacakan tiket publik sedang disiapkan. Pegawai yang sudah masuk dapat
        memantau tiket melalui menu <strong>Tiket Saya</strong> setelah login.
      </p>
      <p style={{ marginTop: 24 }}>
        <a href="/login">Masuk ke Suaraku</a>
      </p>
    </main>
  );
}
