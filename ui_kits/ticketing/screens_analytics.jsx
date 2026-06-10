// screens_analytics.jsx — Dashboard Analitik Pimpinan. Exports: AnalyticsScreen

const DSan = window.BPSKaltaraDesignSystem_4c3941;

function VolumeChart() {
  const data = window.ANALYTICS.bulanan;
  const max = Math.max(...data.map(d => d.masuk));
  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div><div className="t-panel__title">Tren Volume Tiket</div><div className="t-hbar__val" style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))', fontFamily: 'var(--font-sans)', fontSize: 11.5, marginTop: 2 }}>6 bulan terakhir</div></div>
        <div className="t-chartlegend">
          <span><i style={{ background: 'hsl(var(--brand-primary))' }}></i> Masuk</span>
          <span><i style={{ background: 'hsl(var(--feedback-success))' }}></i> Selesai</span>
        </div>
      </div>
      <div style={{ padding: '8px 18px 18px' }}>
        <div className="t-vbars">
          {data.map((d, i) => (
            <div className="t-vbars__col" key={i}>
              <div className="t-vbars__pair">
                <div className="t-vbars__bar" title={`Masuk: ${d.masuk}`} style={{ height: `${(d.masuk / max) * 100}%`, background: 'hsl(var(--brand-primary))' }}></div>
                <div className="t-vbars__bar" title={`Selesai: ${d.selesai}`} style={{ height: `${(d.selesai / max) * 100}%`, background: 'hsl(var(--feedback-success))' }}></div>
              </div>
              <div className="t-vbars__lbl">{d.bln}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CategoryChart() {
  const cats = [...window.ANALYTICS.kategori].sort((a, b) => b.count - a.count);
  const max = cats[0].count;
  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div className="t-panel__title">Masalah Terbanyak</div>
      </div>
      <div style={{ padding: '16px 18px 18px' }}>
        {cats.map(c => {
          const cat = window.catById(c.id);
          const color = window.BIDANG[cat.bidang].color;
          return (
            <div className="t-hbar" key={c.id}>
              <div className="t-hbar__top">
                <span className="t-hbar__name"><span style={{ color: `hsl(${color})`, display: 'flex' }}><window.TIcon name={cat.icon} size={15} /></span>{cat.label}</span>
                <span className="t-hbar__val">{c.count}</span>
              </div>
              <div className="t-hbar__track"><div className="t-hbar__fill" style={{ width: `${(c.count / max) * 100}%`, background: `hsl(${color})` }}></div></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AdminPerformance() {
  return (
    <div className="t-panel">
      <div className="t-panel__head"><div className="t-panel__title">Kinerja Tim Admin</div><div className="t-hbar__val" style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))', fontFamily: 'var(--font-sans)', fontSize: 11.5 }}>Kuartal berjalan</div></div>
      <table className="t-mtable" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
        <thead><tr><th>Admin</th><th>Bidang</th><th style={{ textAlign: 'right' }}>Tiket Ditangani</th><th style={{ textAlign: 'right' }}>Rata-rata Waktu</th><th style={{ textAlign: 'right' }}>Rating</th></tr></thead>
        <tbody>
          {window.ANALYTICS.admin.map(a => {
            const u = window.userById(a.id);
            const b = window.BIDANG[u.bidang];
            return (
              <tr key={a.id}>
                <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><window.Avatar user={u} size={28} /><span style={{ fontWeight: 600 }}>{u.nama}</span></div></td>
                <td><span className="t-rolebadge" style={{ background: `hsl(${b.color} / .12)`, color: `hsl(${b.color})` }}>{b.label}</span></td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{a.tiket}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'hsl(var(--content-secondary))' }}>{String(a.avgHari).replace('.', ',')} hari</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <window.Stars value={Math.round(a.rating)} size={13} />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, fontWeight: 600 }}>{String(a.rating).replace('.', ',')}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StatusDonut() {
  const seg = window.ANALYTICS.status;
  const total = seg.reduce((s, x) => s + x.n, 0);
  let acc = 0;
  const stops = seg.map(s => {
    const from = (acc / total) * 100; acc += s.n; const to = (acc / total) * 100;
    return `hsl(${s.hsl}) ${from}% ${to}%`;
  }).join(', ');
  return (
    <div className="t-panel">
      <div className="t-panel__head"><div className="t-panel__title">Komposisi Status</div><div className="t-hbar__val" style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))', fontFamily: 'var(--font-sans)', fontSize: 11.5 }}>Sepanjang waktu</div></div>
      <div style={{ padding: 18 }}>
        <div className="t-donut-wrap">
          <div className="t-donut" style={{ background: `conic-gradient(${stops})` }}>
            <div className="t-donut__hole"><b>{new Intl.NumberFormat('id-ID').format(total)}</b><span>total tiket</span></div>
          </div>
          <div className="t-donut-legend">
            {seg.map((s, i) => (
              <div key={i}><i style={{ background: `hsl(${s.hsl})` }}></i>{s.k}<b>{Math.round((s.n / total) * 100)}%</b></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Satisfaction() {
  const k = window.ANALYTICS.kepuasan;
  const total = k.reduce((s, x) => s + x.n, 0);
  const max = Math.max(...k.map(x => x.n));
  return (
    <div className="t-panel">
      <div className="t-panel__head"><div className="t-panel__title">Kepuasan Pegawai</div><div className="t-hbar__val" style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))', fontFamily: 'var(--font-sans)', fontSize: 11.5 }}>{new Intl.NumberFormat('id-ID').format(total)} penilaian</div></div>
      <div style={{ padding: 18 }}>
        <div className="t-sat">
          <div className="t-sat__big">
            <b>{String(window.ANALYTICS.ringkasan.kepuasan).replace('.', ',')}</b>
            <window.Stars value={5} size={15} />
            <span>dari 5,0</span>
          </div>
          <div className="t-sat__bars">
            {k.map(row => (
              <div className="t-sat__row" key={row.star}>
                <span className="t-sat__star">{row.star}<window.TIcon name="star" size={11} style={{ fill: 'currentColor', color: 'hsl(var(--amber-400))' }} /></span>
                <span className="t-sat__track"><span className="t-sat__fill" style={{ width: `${(row.n / max) * 100}%` }}></span></span>
                <span className="t-sat__n">{row.n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AnalyticsScreen() {
  const r = window.ANALYTICS.ringkasan;
  return (
    <div>
      <div className="t-pagehead">
        <span className="t-eyebrow">Dashboard Pimpinan</span>
        <h1>Analitik Layanan</h1>
        <p>Ikhtisar kinerja penanganan tiket dan kepuasan pegawai — Provinsi Kalimantan Utara.</p>
      </div>
      <div className="t-kpis">
        <DSan.KpiCard label="Total Tiket" value={new Intl.NumberFormat('id-ID').format(r.total)} delta={r.totalDelta} trend="up" period="Kuartal berjalan" />
        <DSan.KpiCard label="Tingkat Penyelesaian" value={r.selesaiPct + '%'} delta="Stabil" trend="neutral" period="96% tertangani" />
        <DSan.KpiCard label="Rata-rata Penyelesaian" value={String(r.avgHari).replace('.', ',') + ' hari'} delta={r.avgDelta} trend="up" period="Lebih cepat" />
        <DSan.KpiCard label="Kepuasan Pegawai" value={String(r.kepuasan).replace('.', ',') + '/5'} delta="+0,2 poin" trend="up" period="872 penilaian" />
      </div>
      <div className="t-an-grid t-an-2"><VolumeChart /><CategoryChart /></div>
      <div className="t-an-grid"><AdminPerformance /></div>
      <div className="t-an-grid t-an-2b"><Satisfaction /><StatusDonut /></div>
    </div>
  );
}

Object.assign(window, { AnalyticsScreen });
