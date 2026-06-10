// screens_admin.jsx — Admin inbox (enhanced table, GitHub-issues style). Exports: AdminInboxScreen

const DSad = window.BPSKaltaraDesignSystem_4c3941;

function AdminInboxScreen({ bidang, onOpen, onToast }) {
  // bidang = 'ipds' | 'umum' | null (superadmin sees all)
  const inScope = window.TICKETS.filter(t => {
    if (!bidang) return true;
    return window.catById(t.kategori).bidang === bidang;
  });
  const [tab, setTab] = React.useState('terbuka');
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState('semua');

  const openCount = inScope.filter(t => !['ditutup'].includes(t.status)).length;
  const closedCount = inScope.filter(t => ['ditutup'].includes(t.status)).length;

  let rows = inScope.filter(t => tab === 'terbuka' ? !['ditutup'].includes(t.status) : ['ditutup'].includes(t.status));
  if (cat !== 'semua') rows = rows.filter(t => t.kategori === cat);
  if (q.trim()) rows = rows.filter(t => (t.judul + t.id).toLowerCase().includes(q.toLowerCase()));
  rows = rows.slice().sort((a, b) => new Date(b.diperbarui) - new Date(a.diperbarui));

  const cats = bidang ? window.CATEGORIES.filter(c => c.bidang === bidang) : window.CATEGORIES;

  const stats = [
    { label: 'Tiket Baru', value: String(inScope.filter(t => t.status === 'baru').length), trend: 'neutral', sub: 'Perlu ditinjau' },
    { label: 'Sedang Diproses', value: String(inScope.filter(t => t.status === 'diproses').length), trend: 'neutral' },
    { label: 'Belum Ditugaskan', value: String(inScope.filter(t => !t.assignee && t.status !== 'ditutup').length), trend: 'neutral' },
    { label: 'Selesai Bulan Ini', value: String(inScope.filter(t => ['selesai', 'ditutup'].includes(t.status)).length), trend: 'up' },
  ];

  return (
    <div>
      <div className="t-pagehead">
        <h1>Kotak Masuk Tiket</h1>
        <p>{bidang ? `Tiket untuk ranah Admin ${window.BIDANG[bidang].label} — ${window.BIDANG[bidang].full}.` : 'Seluruh tiket lintas bidang.'}</p>
      </div>

      <div className="t-kpis">
        {stats.map((s, i) => <DSad.KpiCard key={i} label={s.label} value={s.value} period={s.sub || ''} trend={s.trend} />)}
      </div>

      {/* filter bar */}
      <div className="t-issbar">
        <div className="t-tabs">
          <button className={`t-tab${tab === 'terbuka' ? ' is-active' : ''}`} onClick={() => setTab('terbuka')}>
            <window.TIcon name="inbox" size={14} /> Terbuka <span className="t-tab__c">{openCount}</span>
          </button>
          <button className={`t-tab${tab === 'ditutup' ? ' is-active' : ''}`} onClick={() => setTab('ditutup')}>
            <window.TIcon name="check" size={14} /> Ditutup <span className="t-tab__c">{closedCount}</span>
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative', width: 220 }}>
          <DSad.Input icon={<window.TIcon name="search" size={14} />} placeholder="Cari tiket…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select value={cat} onChange={e => setCat(e.target.value)}
                style={{ height: 36, border: '1.5px solid hsl(var(--border-default))', borderRadius: 'var(--radius-md)', padding: '0 10px', fontSize: 13, fontFamily: 'var(--font-sans)', color: 'hsl(var(--content-primary))', background: 'hsl(var(--surface-raised))' }}>
          <option value="semua">Semua kategori</option>
          {cats.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      {/* table */}
      <div className="t-isstable">
        {rows.length === 0
          ? <div className="t-empty" style={{ padding: 40 }}>Tidak ada tiket yang cocok.</div>
          : rows.map(t => {
            const s = window.TICKET_STATUS[t.status];
            const assignee = window.userById(t.assignee);
            return (
              <div key={t.id} className="t-issrow" onClick={() => onOpen(t.id)}>
                <span className="t-issrow__icon" style={{ color: `hsl(${s.hsl})` }}>
                  <window.TIcon name={['selesai', 'ditutup'].includes(t.status) ? 'checkCircle' : 'ticket'} size={17} />
                </span>
                <div className="t-issrow__main">
                  <div className="t-issrow__title">{t.judul}</div>
                  <div className="t-issrow__sub">
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{t.id}</span>
                    <span className="t-dot-sep" />
                    <span>diperbarui {window.formatRelative(t.diperbarui)}</span>
                    <window.TCat id={t.kategori} />
                  </div>
                </div>
                <div className="t-issrow__right">
                  <window.TPriority level={t.prioritas} />
                  <window.TStatus status={t.status} size="sm" />
                  <window.Avatar user={assignee} size={26} />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

Object.assign(window, { AdminInboxScreen });
