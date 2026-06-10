// screens_notif.jsx — Konfigurasi Notifikasi & Webhook (Super Admin). Exports: NotifScreen

const DSn = window.BPSKaltaraDesignSystem_4c3941;

function Switch({ on, onClick }) {
  return <button className={`t-switch${on ? ' is-on' : ''}`} role="switch" aria-checked={on} onClick={onClick}></button>;
}

function NotifScreen({ onToast }) {
  const [channels, setChannels] = React.useState({ email: true, wa: true, app: true });
  const [webhooks, setWebhooks] = React.useState(window.WEBHOOKS.map(w => ({ ...w })));
  // matrix: { eventId: { email, wa, app } }
  const [matrix, setMatrix] = React.useState(() => {
    const m = {};
    window.NOTIF_EVENTS.forEach(e => { m[e.id] = { email: true, wa: e.id === 'baru' || e.id === 'sla', app: true }; });
    return m;
  });

  const toggleChan = (k) => { setChannels(c => ({ ...c, [k]: !c[k] })); onToast(`Saluran ${k.toUpperCase()} ${channels[k] ? 'dinonaktifkan' : 'diaktifkan'}`); };
  const toggleMatrix = (evt, ch) => setMatrix(m => ({ ...m, [evt]: { ...m[evt], [ch]: !m[evt][ch] } }));
  const toggleWebhook = (id) => setWebhooks(ws => ws.map(w => w.id === id ? { ...w, aktif: !w.aktif } : w));

  const CHAN = [
    { k: 'email', icon: 'message', color: '214 89% 45%', nm: 'Email', ds: 'Kirim notifikasi ke email dinas pegawai & admin', cfg: 'smtp.bps.go.id' },
    { k: 'wa', icon: 'send', color: '160 84% 39%', nm: 'WhatsApp (Bot Internal)', ds: 'Pesan instan via gateway WhatsApp internal', cfg: 'wa-gw.bps.go.id' },
    { k: 'app', icon: 'bell', color: '32 95% 44%', nm: 'Notifikasi In-App', ds: 'Lonceng notifikasi di dalam aplikasi', cfg: 'aktif default' },
  ];

  return (
    <div>
      <div className="t-pagehead">
        <span className="t-eyebrow">Administrasi</span>
        <h1>Notifikasi &amp; Webhook</h1>
        <p>Atur saluran notifikasi otomatis dan integrasi webhook untuk setiap peristiwa tiket.</p>
      </div>

      {/* Channels */}
      <div className="t-panel" style={{ marginBottom: 20 }}>
        <div className="t-panel__head"><div className="t-panel__title">Saluran Notifikasi</div>
          <DSn.Button size="sm" variant="outline" onClick={() => onToast('Notifikasi uji dikirim ke semua saluran aktif')}><window.TIcon name="send" size={14} /> Kirim Uji</DSn.Button>
        </div>
        {CHAN.map(c => (
          <div className="t-chan" key={c.k}>
            <span className="t-chan__ic" style={{ background: `hsl(${c.color} / .12)`, color: `hsl(${c.color})` }}><window.TIcon name={c.icon} size={19} /></span>
            <div style={{ flex: 1 }}>
              <div className="t-chan__nm">{c.nm}</div>
              <div className="t-chan__ds">{c.ds}</div>
            </div>
            <span className="t-chan__cfg">{c.cfg}</span>
            <Switch on={channels[c.k]} onClick={() => toggleChan(c.k)} />
          </div>
        ))}
      </div>

      {/* Event → channel matrix */}
      <div className="t-panel" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        <div className="t-panel__head"><div className="t-panel__title">Matriks Pemicu</div><div className="t-hbar__val" style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))', fontFamily: 'var(--font-sans)', fontSize: 11.5 }}>Pilih saluran untuk tiap peristiwa</div></div>
        <table className="t-matrix t-mtable" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
          <thead><tr><th>Peristiwa</th><th className="ch">Email</th><th className="ch">WhatsApp</th><th className="ch">In-App</th></tr></thead>
          <tbody>
            {window.NOTIF_EVENTS.map(e => (
              <tr key={e.id}>
                <td><div className="t-evt__lbl">{e.label}</div><div className="t-evt__desc">{e.desc}</div></td>
                {['email', 'wa', 'app'].map(ch => (
                  <td className="ch" key={ch} style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex' }}><Switch on={matrix[e.id][ch] && channels[ch]} onClick={() => channels[ch] ? toggleMatrix(e.id, ch) : onToast(`Aktifkan saluran ${ch.toUpperCase()} terlebih dahulu`)} /></div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Webhooks */}
      <div className="t-panel" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        <div className="t-panel__head"><div className="t-panel__title">Webhook Gateway</div>
          <DSn.Button size="sm" onClick={() => onToast('Form tambah webhook (demo)')}><window.TIcon name="plus" size={14} /> Tambah Webhook</DSn.Button>
        </div>
        <table className="t-mtable" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
          <thead><tr><th>Endpoint</th><th>Peristiwa Terpicu</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
          <tbody>
            {webhooks.map(w => (
              <tr key={w.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{w.nama}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'hsl(var(--content-tertiary))', marginTop: 2 }}>{w.url}</div>
                </td>
                <td>
                  <div className="t-wh-events">
                    {w.events.map(ev => <span className="t-wh-chip" key={ev}>{window.NOTIF_EVENTS.find(e => e.id === ev)?.label.split(' ')[0]}</span>)}
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}><div style={{ display: 'inline-flex' }}><Switch on={w.aktif} onClick={() => toggleWebhook(w.id)} /></div></td>
                <td style={{ textAlign: 'right' }}>
                  <button onClick={() => onToast(`Uji kirim ke ${w.nama}`)} style={{ background: 'none', border: '1px solid hsl(var(--border-subtle))', borderRadius: 'var(--radius-sm)', padding: 5, cursor: 'pointer', color: 'hsl(var(--content-secondary))', display: 'inline-flex' }} title="Uji kirim"><window.TIcon name="send" size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payload sample */}
      <div className="t-panel">
        <div className="t-panel__head"><div className="t-panel__title">Contoh Payload</div><span className="t-chan__cfg">POST · application/json</span></div>
        <div style={{ padding: 18 }}>
          <div className="t-code"><span className="k">{'{'}</span>
{'  '}<span className="k">"event"</span>: <span className="s">"ticket.created"</span>,
{'  '}<span className="k">"ticket_id"</span>: <span className="s">"TKT-2024-0312"</span>,
{'  '}<span className="k">"kategori"</span>: <span className="s">"Gangguan TI"</span>,
{'  '}<span className="k">"prioritas"</span>: <span className="s">"tinggi"</span>,
{'  '}<span className="k">"bidang"</span>: <span className="s">"IPDS"</span>,
{'  '}<span className="k">"created_by"</span>: <span className="s">"Ahmad Suhardi"</span>,
{'  '}<span className="k">"timestamp"</span>: <span className="s">"2024-06-03T08:14:00+08:00"</span>
<span className="k">{'}'}</span></div>
          <div style={{ fontSize: 12, color: 'hsl(var(--content-tertiary))', marginTop: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
            <window.TIcon name="shield" size={14} /> Payload kritik &amp; saran anonim tidak menyertakan <code style={{ fontFamily: 'var(--font-mono)' }}>created_by</code> maupun alamat IP.
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { NotifScreen });
