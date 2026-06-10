// screens_public.jsx — Beranda hub + Lacak Tiket. Exports: HubScreen, LacakScreen

const DSp = window.BPSKaltaraDesignSystem_4c3941;

/* ---------------- Login (public entry) ---------------- */
function LoginScreen({ persona, onPersona, onLogin, onAnon }) {
  const [busy, setBusy] = React.useState(false);
  const submit = (e) => { e.preventDefault(); setBusy(true); setTimeout(() => { setBusy(false); onLogin(); }, 650); };
  return (
    <div className="t-login">
      <div className="t-login__brand">
        <div className="t-login__texture" aria-hidden="true"></div>
        <div className="t-login__bars" aria-hidden="true">
          <span style={{ height: '34%' }}></span>
          <span style={{ height: '58%' }}></span>
          <span style={{ height: '46%' }}></span>
          <span className="is-amber" style={{ height: '84%' }}></span>
          <span style={{ height: '54%' }}></span>
          <span style={{ height: '72%' }}></span>
          <span style={{ height: '42%' }}></span>
          <span style={{ height: '92%' }}></span>
          <span style={{ height: '50%' }}></span>
          <span style={{ height: '66%' }}></span>
          <span style={{ height: '38%' }}></span>
          <span style={{ height: '60%' }}></span>
        </div>
        <div className="t-login__brandtop">
          <div className="t-login__logo">
            <img src="../../assets/bps-logo.png" alt="BPS" />
            <div><div className="t1">Ticketing &amp; Feedback Hub</div><div className="t2">BPS Provinsi Kalimantan Utara</div></div>
          </div>
        </div>
        <div className="t-login__hero">
          <span className="t-login__eyebrow">Portal Layanan Internal</span>
          <h2>Satu pintu untuk setiap <em>laporan</em><br />dan <em>masukan</em>.</h2>
          <p>Masuk dengan akun pegawai untuk membuat dan memantau tiket. Belum punya akun, atau ingin menyampaikan masukan tanpa identitas? Saluran kritik &amp; saran anonim tersedia tanpa login.</p>
          <ul className="t-login__feats">
            <li><span className="fic"><window.TIcon name="checkCircle" size={15} /></span> Pelaporan terlacak &amp; transparan</li>
            <li><span className="fic"><window.TIcon name="shield" size={15} /></span> Kritik &amp; saran sepenuhnya anonim</li>
            <li><span className="fic"><window.TIcon name="book" size={15} /></span> Setiap solusi terdokumentasi otomatis</li>
          </ul>
        </div>
        <div className="t-login__brandfoot">
          <div className="t-login__stats">
            <div className="stat"><b>1.240+</b><span>Tiket ditangani</span></div>
            <div className="stat"><b>1,8 hari</b><span>Rata-rata selesai</span></div>
            <div className="stat"><b>4,6/5</b><span>Kepuasan pegawai</span></div>
          </div>
          <div className="t-login__foot">© 2024 Badan Pusat Statistik Provinsi Kalimantan Utara</div>
        </div>
      </div>
      <div className="t-login__form">
        <div className="t-login__demo">
          <div className="hint">Demo · lihat sebagai</div>
          <window.PersonaSwitcher current={persona} onChange={onPersona} />
        </div>
        <form className="t-login__card" onSubmit={submit}>
          <h1>Masuk ke akun Anda</h1>
          <p className="sub">Gunakan akun SSO BPS atau kredensial aplikasi.</p>
          <div className="t-field">
            <label className="label">Email atau NIP</label>
            <DSp.Input icon={<window.TIcon name="user" size={14} />} placeholder="nama@bps.go.id" defaultValue="ahmad.suhardi@bps.go.id" />
          </div>
          <div className="t-field">
            <label className="label">Kata Sandi</label>
            <DSp.Input icon={<window.TIcon name="lock" size={14} />} type="password" placeholder="Masukkan kata sandi" defaultValue="password" />
          </div>
          <label className="t-login__remember"><input type="checkbox" defaultChecked /> Ingat perangkat ini selama 30 hari</label>
          <DSp.Button type="submit" size="lg" style={{ width: '100%' }}>{busy ? 'Memproses…' : 'Masuk'}</DSp.Button>
          <div style={{ marginTop: 10 }}>
            <DSp.Button type="button" variant="outline" size="lg" style={{ width: '100%' }} onClick={onLogin}>
              <window.TIcon name="lock" size={15} /> Masuk dengan SSO BPS
            </DSp.Button>
          </div>
          <div className="t-login__sep">atau tanpa login</div>
          <div className="t-login__anon" onClick={onAnon}>
            <span className="ic"><window.TIcon name="shield" size={19} /></span>
            <div style={{ flex: 1 }}>
              <h4>Kirim Kritik &amp; Saran Anonim</h4>
              <p>Tanpa akun, tanpa identitas terekam.</p>
            </div>
            <span className="arr"><window.TIcon name="chevronRight" size={18} /></span>
          </div>
        </form>
      </div>
    </div>
  );
}

function HubScreen({ onGo }) {
  const actions = [
    { id: 'lapor',  icon: 'plus',    bg: '214 52% 20%', fg: '#fff', title: 'Buat Tiket Laporan', desc: 'Laporkan gangguan TI, permintaan aplikasi, pengadaan, atau sarana & prasarana.' },
    { id: 'lacak',  icon: 'search',  bg: '214 89% 45%', fg: '#fff', title: 'Lacak Tiket', desc: 'Pantau status dan progres tiket Anda dengan nomor tiket.' },
    { id: 'anon',   icon: 'shield',  bg: '262 72% 52%', fg: '#fff', title: 'Kritik & Saran Anonim', desc: 'Sampaikan masukan tanpa login. Identitas Anda tidak direkam sama sekali.' },
    { id: 'kb',     icon: 'book',    bg: '160 84% 33%', fg: '#fff', title: 'Pusat Bantuan (FAQ)', desc: 'Temukan solusi mandiri untuk masalah yang sering terjadi.' },
  ];
  return (
    <div className="t-pub__body">
      <div className="t-hero">
        <span className="t-eyebrow">Portal Layanan Internal</span>
        <h1>Satu pintu untuk setiap laporan dan masukan.</h1>
        <p>Sampaikan gangguan, permintaan, atau saran Anda kepada tim yang tepat — dan pantau penyelesaiannya secara transparan.</p>
      </div>
      <div className="t-actions">
        {actions.map(a => (
          <button key={a.id} className="t-action" onClick={() => onGo(a.id)}>
            <span className="t-action__ico" style={{ background: `hsl(${a.bg})`, color: a.fg }}><window.TIcon name={a.icon} size={22} /></span>
            <div style={{ flex: 1 }}>
              <h3>{a.title}</h3>
              <p>{a.desc}</p>
            </div>
            <span className="t-action__arrow"><window.TIcon name="chevronRight" size={20} /></span>
          </button>
        ))}
      </div>
      <div className="t-divider" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {[['142', 'Tiket bulan ini'], ['1,8 hari', 'Rata-rata penyelesaian'], ['96%', 'Tiket terselesaikan'], ['4,6', 'Rata-rata kepuasan']].map(([v, l], i) => (
          <div key={i} style={{ textAlign: 'center', padding: '6px 0' }}>
            <div className="numeric" style={{ fontSize: 26, fontWeight: 700, color: 'hsl(var(--content-primary))', fontFamily: 'var(--font-mono)' }}>{v}</div>
            <div style={{ fontSize: 12, color: 'hsl(var(--content-secondary))', marginTop: 3 }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LacakScreen({ onBack, onOpenTicket }) {
  const [q, setQ] = React.useState('');
  const [result, setResult] = React.useState(undefined); // undefined=idle, null=notfound, obj=found
  const search = (e) => {
    e && e.preventDefault();
    const found = window.TICKETS.find(t => t.id.toLowerCase() === q.trim().toLowerCase());
    setResult(found || null);
  };
  return (
    <div className="t-pub__body" style={{ maxWidth: 680 }}>
      <button className="t-back" onClick={onBack}><window.TIcon name="arrowLeft" size={16} /> Kembali ke beranda</button>
      <div style={{ marginBottom: 24 }}>
        <span className="t-eyebrow">Lacak Tiket</span>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 32, margin: '8px 0 0', color: 'hsl(var(--content-primary))' }}>Pantau status laporan Anda</h1>
        <p style={{ fontSize: 14, color: 'hsl(var(--content-secondary))', marginTop: 8 }}>Masukkan nomor tiket yang Anda terima saat membuat laporan.</p>
      </div>
      <form onSubmit={search} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <DSp.Input icon={<window.TIcon name="search" size={15} />} placeholder="Contoh: TKT-2024-0312" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <DSp.Button type="submit">Lacak</DSp.Button>
      </form>
      <div className="t-hintsm" style={{ marginBottom: 22 }}>Coba: <span className="t-link" onClick={() => { setQ('TKT-2024-0312'); }}>TKT-2024-0312</span></div>

      {result === null && (
        <DSp.Alert tone="warning" title="Tiket tidak ditemukan" icon={<window.TIcon name="alert" size={16} />}>
          Nomor tiket tidak dikenali. Periksa kembali penulisannya, termasuk tanda hubung.
        </DSp.Alert>
      )}
      {result && (
        <div className="t-panel" style={{ padding: 0 }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid hsl(var(--border-subtle))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'hsl(var(--content-tertiary))' }}>{result.id}</span>
              <window.TStatus status={result.status} />
            </div>
            <div style={{ fontSize: 17, fontWeight: 700, color: 'hsl(var(--content-primary))' }}>{result.judul}</div>
            <div style={{ display: 'flex', gap: 9, alignItems: 'center', marginTop: 10 }}>
              <window.TCat id={result.kategori} />
              <window.TPriority level={result.prioritas} />
            </div>
          </div>
          <div style={{ padding: '16px 20px' }}>
            <div className="t-meta-row__k">Perkembangan terkini</div>
            <div className="t-timeline" style={{ marginTop: 4 }}>
              {result.riwayat.slice(-3).reverse().map((r, i) => (
                <div className="t-tl" key={i} style={{ paddingBottom: i === 2 ? 0 : 16 }}>
                  <span className="t-tl__dot"><window.TIcon name={r.tipe === 'buat' ? 'plus' : r.tipe === 'tutup' ? 'check' : r.tipe === 'status' ? 'clock' : 'message'} size={13} /></span>
                  <div className="t-tl__head"><span className="t-tl__who">{window.userById(r.who)?.nama || 'Pengguna'}</span> — {r.teks}</div>
                  <div className="t-tl__time">{window.formatRelative(r.t)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { LoginScreen, HubScreen, LacakScreen });
