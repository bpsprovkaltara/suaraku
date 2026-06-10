export function ComingSoon({ title, desc }: { title: string; desc?: string }) {
  return (
    <div>
      <div className="t-pagehead">
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      <div className="t-empty">Modul ini sedang dibangun. Segera hadir.</div>
    </div>
  );
}
