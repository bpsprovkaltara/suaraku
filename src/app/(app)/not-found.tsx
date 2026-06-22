import Link from "next/link";

// 404 for the authenticated app shell.
export default function NotFound() {
  return (
    <div>
      <div className="t-pagehead">
        <h1>Halaman tidak ditemukan</h1>
        <p>Halaman yang Anda cari tidak ada atau telah dipindahkan.</p>
      </div>
      <div className="t-empty">
        <Link href="/beranda" className="t-priochip">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
