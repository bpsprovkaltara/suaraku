// screens_kb.jsx — Knowledge Base / FAQ. Exports: KBScreen

const DSkb = window.BPSKaltaraDesignSystem_4c3941;

function KBScreen({ embedded = false }) {
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState('f1');
  const [cat, setCat] = React.useState('semua');

  const cats = [{ id: 'semua', label: 'Semua' }, ...window.CATEGORIES.map(c => ({ id: c.id, label: c.label }))];
  let items = window.FAQ;
  if (cat !== 'semua') items = items.filter(f => f.kategori === cat);
  if (q.trim()) items = items.filter(f => (f.q + f.a + f.tag).toLowerCase().includes(q.toLowerCase()));

  const Wrap = ({ children }) => embedded
    ? <div>{children}</div>
    : <div className="t-pub__body" style={{ maxWidth: 760 }}>{children}</div>;

  return (
    <Wrap>
      {!embedded && (
        <div className="t-hero" style={{ marginBottom: 28 }}>
          <span className="t-eyebrow">Pusat Bantuan</span>
          <h1 style={{ fontSize: 36 }}>Temukan jawabannya sebelum membuat tiket</h1>
        </div>
      )}
      {embedded && (
        <div className="t-pagehead">
          <h1>Knowledge Base</h1>
          <p>Solusi mandiri untuk kendala yang sering terjadi.</p>
        </div>
      )}

      <div className={embedded ? '' : 't-kbsearch'} style={embedded ? { marginBottom: 16, maxWidth: 460 } : {}}>
        <DSkb.Input icon={<window.TIcon name="search" size={15} />} placeholder="Cari pertanyaan atau kata kunci…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 18, justifyContent: embedded ? 'flex-start' : 'center' }}>
        {cats.map(c => (
          <button key={c.id} className={`t-priochip${cat === c.id ? ' is-sel' : ''}`}
                  style={{ flex: 'none', padding: '6px 14px', ...(cat === c.id ? { borderColor: 'hsl(var(--brand-primary))', color: 'hsl(var(--content-primary))', background: 'hsl(var(--navy-50))' } : {}) }}
                  onClick={() => setCat(c.id)}>{c.label}</button>
        ))}
      </div>

      {items.length === 0
        ? <div className="t-empty">Tidak ada artikel yang cocok. Anda dapat <span className="t-link">membuat tiket baru</span>.</div>
        : items.map(f => (
          <div key={f.id} className={`t-faq${open === f.id ? ' is-open' : ''}`}>
            <div className="t-faq__q" onClick={() => setOpen(open === f.id ? null : f.id)}>
              <span style={{ color: 'hsl(var(--content-tertiary))', display: 'flex' }}><window.TIcon name="helpCircle" size={18} /></span>
              <h4>{f.q}</h4>
              {f.populer && <DSkb.Badge variant="accent">Populer</DSkb.Badge>}
              <span className="t-faq__chev"><window.TIcon name="chevronDown" size={18} /></span>
            </div>
            {open === f.id && <div className="t-faq__a">{f.a}</div>}
          </div>
        ))}
    </Wrap>
  );
}

Object.assign(window, { KBScreen });
