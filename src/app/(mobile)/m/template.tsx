/** Isi halaman `/m` masuk dengan fade + naik (token DS `animate-page-in`); header dan tab bawah tetap diam. */
export default function MobileTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
