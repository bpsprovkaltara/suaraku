// screens_anon.jsx — Kritik & Saran anonim (zero-knowledge). Exports: AnonScreen

const DSa = window.BPSKaltaraDesignSystem_4c3941;

function AnonScreen({ onBack, onSubmit }) {
  const [topik, setTopik] = React.useState('layanan');
  const [pesan, setPesan] = React.useState('');
  const [sent, setSent] = React.useState(false);
  const topics = [
    { id: 'layanan', label: 'Kualitas Layanan' },
    { id: 'fasilitas', label: 'Fasilitas Kantor' },
    { id: 'sistem', label: 'Sistem & Aplikasi' },
    { id: 'lainnya', label: 'Lainnya' },
  ];
  const submit = (e) => {
    e.preventDefault();
    if (!pesan.trim()) return;
    setSent(true);
    onSubmit && onSubmit();
  };

  if (sent) {
    return (
      <div className="t-pub__body" style={{ maxWidth: 560 }}>
        <div className="t-panel" style={{ padding: '40px 32px', textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'hsl(var(--feedback-success-bg))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: 'hsl(var(--feedback-success))' }}>
            <window.TIcon name="checkCircle" size={30} />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'hsl(var(--content-primary))', margin: 0 }}>Terima kasih atas masukan Anda</h2>
          <p style={{ fontSize: 14, color: 'hsl(var(--content-secondary))', marginTop: 10, lineHeight: 1.6 }}>
            Saran Anda telah diterima secara <strong>anonim</strong>. Tidak ada identitas, alamat IP, maupun jejak perangkat yang kami simpan. Tidak ada nomor tiket karena masukan ini sengaja tidak dapat ditelusuri.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24 }}>
            <DSa.Button variant="outline" onClick={() => { setSent(false); setPesan(''); }}>Kirim masukan lain</DSa.Button>
            <DSa.Button onClick={onBack}>Kembali ke beranda</DSa.Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="t-pub__body" style={{ maxWidth: 640 }}>
      <button className="t-back" onClick={onBack}><window.TIcon name="arrowLeft" size={16} /> Kembali ke beranda</button>

      <div className="t-anon-banner">
        <span className="t-anon-banner__ico"><window.TIcon name="shield" size={22} /></span>
        <div>
          <h3>Mode Anonim Penuh (Zero-Knowledge)</h3>
          <p>Saluran ini sengaja dirancang agar Anda dapat berbicara dengan jujur dan aman. Kami tidak dapat — dan tidak akan — mengetahui siapa Anda.</p>
          <div className="t-anon-checks">
            <span className="t-anon-check"><window.TIcon name="check" size={13} /> Tanpa login</span>
            <span className="t-anon-check"><window.TIcon name="check" size={13} /> Tanpa identitas</span>
            <span className="t-anon-check"><window.TIcon name="check" size={13} /> Tanpa rekam IP</span>
            <span className="t-anon-check"><window.TIcon name="check" size={13} /> Tanpa jejak perangkat</span>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="t-panel" style={{ padding: 22 }}>
        <div className="t-field">
          <label className="label">Topik masukan</label>
          <div className="t-priorow" style={{ flexWrap: 'wrap' }}>
            {topics.map(t => (
              <button type="button" key={t.id}
                      className={`t-priochip${topik === t.id ? ' is-sel' : ''}`}
                      style={topik === t.id ? { borderColor: 'hsl(var(--brand-primary))', boxShadow: '0 0 0 3px hsl(var(--brand-primary) / .1)', background: 'hsl(var(--navy-50))' } : {}}
                      onClick={() => setTopik(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="t-field">
          <label className="label">Kritik atau saran Anda</label>
          <textarea className="t-textarea" placeholder="Tuliskan masukan Anda secara jujur dan konstruktif…" value={pesan} onChange={e => setPesan(e.target.value)} />
          <div className="t-hintsm">Hindari mencantumkan nama atau detail yang dapat mengungkap identitas Anda sendiri.</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'hsl(var(--content-tertiary))', marginBottom: 16 }}>
          <window.TIcon name="eyeOff" size={14} />
          Formulir ini tidak meminta dan tidak menyimpan data pribadi apa pun.
        </div>
        <DSa.Button type="submit" size="lg" style={{ width: '100%' }} variant={pesan.trim() ? 'default' : 'secondary'}>
          <window.TIcon name="send" size={16} /> Kirim Masukan Anonim
        </DSa.Button>
      </form>
    </div>
  );
}

Object.assign(window, { AnonScreen });
