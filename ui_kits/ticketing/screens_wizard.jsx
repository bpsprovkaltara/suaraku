// screens_wizard.jsx — Buat tiket, wizard 3 langkah. Exports: WizardScreen

const DSw = window.BPSKaltaraDesignSystem_4c3941;

function WizardScreen({ onCancel, onDone }) {
  const [step, setStep] = React.useState(0);
  const [kategori, setKategori] = React.useState(null);
  const [judul, setJudul] = React.useState('');
  const [deskripsi, setDeskripsi] = React.useState('');
  const [prioritas, setPrioritas] = React.useState('sedang');
  const [lampiran, setLampiran] = React.useState([]);
  const [done, setDone] = React.useState(null); // ticket id when submitted

  const steps = ['Kategori', 'Detail Laporan', 'Tinjau & Kirim'];
  const cat = kategori ? window.catById(kategori) : null;
  const canNext = step === 0 ? !!kategori : step === 1 ? judul.trim() && deskripsi.trim() : true;

  const submit = () => {
    const id = 'TKT-2024-0' + (313 + Math.floor(Math.random() * 80));
    setDone(id); // show the confirmation screen; its buttons drive navigation
  };

  if (done) {
    return (
      <div className="t-wizard">
        <div className="t-panel" style={{ padding: '40px 32px', textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'hsl(var(--feedback-success-bg))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: 'hsl(var(--feedback-success))' }}>
            <window.TIcon name="checkCircle" size={30} />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'hsl(var(--content-primary))', margin: 0 }}>Tiket berhasil dibuat</h2>
          <p style={{ fontSize: 14, color: 'hsl(var(--content-secondary))', marginTop: 10 }}>Laporan Anda telah diteruskan ke <strong>Admin {window.BIDANG[cat.bidang].label}</strong>. Simpan nomor tiket berikut untuk pelacakan.</p>
          <div style={{ display: 'inline-block', fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: 'hsl(var(--content-primary))', background: 'hsl(var(--surface-sunken))', border: '1px solid hsl(var(--border-subtle))', borderRadius: 'var(--radius-md)', padding: '10px 20px', margin: '18px 0 6px', letterSpacing: '.02em' }}>{done}</div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 22 }}>
            <DSw.Button variant="outline" onClick={onCancel}>Ke Beranda</DSw.Button>
            <DSw.Button onClick={() => onDone && onDone(done, true)}>Lihat Tiket Saya</DSw.Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="t-wizard">
      <button className="t-back" onClick={onCancel}><window.TIcon name="arrowLeft" size={16} /> Batal</button>
      <div className="t-pagehead" style={{ marginBottom: 20 }}>
        <span className="t-eyebrow">Buat Tiket</span>
        <h1>Laporkan kebutuhan Anda</h1>
      </div>

      <div className="t-steps">
        {steps.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 && <div className={`t-step__line${i <= step ? ' is-done' : ''}`} />}
            <div className={`t-step${i === step ? ' is-active' : ''}${i < step ? ' is-done' : ''}`}>
              <span className="t-step__num">{i < step ? <window.TIcon name="check" size={14} /> : i + 1}</span>
              <span className="t-step__lbl">{s}</span>
            </div>
          </React.Fragment>
        ))}
      </div>

      <div className="t-panel" style={{ padding: 24 }}>
        {step === 0 && (
          <div>
            <div className="label" style={{ marginBottom: 12, color: 'hsl(var(--content-primary))' }}>Pilih kategori laporan</div>
            <div className="t-catgrid">
              {window.CATEGORIES.map(c => {
                const color = window.BIDANG[c.bidang].color;
                return (
                  <button key={c.id} className={`t-catopt${kategori === c.id ? ' is-sel' : ''}`} onClick={() => setKategori(c.id)}>
                    <span className="t-catopt__ico" style={{ background: `hsl(${color} / .12)`, color: `hsl(${color})` }}><window.TIcon name={c.icon} size={20} /></span>
                    <div>
                      <h4>{c.label}</h4>
                      <p>{c.desc}</p>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: `hsl(${color})`, marginTop: 6, textTransform: 'uppercase', letterSpacing: '.04em' }}>→ Admin {window.BIDANG[c.bidang].label}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <div className="t-field">
              <label className="label">Judul laporan</label>
              <DSw.Input placeholder="Ringkas masalah dalam satu kalimat" value={judul} onChange={e => setJudul(e.target.value)} />
            </div>
            <div className="t-field">
              <label className="label">Deskripsi lengkap</label>
              <textarea className="t-textarea" placeholder="Jelaskan kronologi, lokasi, dan dampaknya agar admin dapat menindaklanjuti dengan cepat…" value={deskripsi} onChange={e => setDeskripsi(e.target.value)} />
            </div>
            <div className="t-field">
              <label className="label">Tingkat prioritas</label>
              <div className="t-priorow">
                {Object.entries(window.PRIORITY).map(([k, p]) => (
                  <button type="button" key={k}
                          className={`t-priochip${prioritas === k ? ' is-sel' : ''}`}
                          style={prioritas === k ? { borderColor: `hsl(${p.hsl})`, color: `hsl(${p.hsl})`, boxShadow: `0 0 0 3px hsl(${p.hsl} / .12)` } : {}}
                          onClick={() => setPrioritas(k)}>{p.label}</button>
                ))}
              </div>
            </div>
            <div className="t-field" style={{ marginBottom: 0 }}>
              <label className="label">Lampiran <span style={{ fontWeight: 400, color: 'hsl(var(--content-tertiary))' }}>(opsional)</span></label>
              <div className="t-dropzone" onClick={() => setLampiran(l => l.length ? l : ['tangkapan-layar.png'])}>
                <window.TIcon name="paperclip" size={18} style={{ marginBottom: 6 }} />
                <div>{lampiran.length ? `${lampiran.length} berkas terlampir · ${lampiran[0]}` : 'Klik untuk melampirkan foto atau dokumen pendukung'}</div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="label" style={{ marginBottom: 12, color: 'hsl(var(--content-primary))' }}>Tinjau laporan sebelum dikirim</div>
            <div className="t-review">
              <div className="t-review__row"><span className="t-review__k">Kategori</span><span className="t-review__v"><window.TCat id={kategori} /></span></div>
              <div className="t-review__row"><span className="t-review__k">Diteruskan ke</span><span className="t-review__v">Admin {window.BIDANG[cat.bidang].label} — {window.BIDANG[cat.bidang].full}</span></div>
              <div className="t-review__row"><span className="t-review__k">Judul</span><span className="t-review__v">{judul}</span></div>
              <div className="t-review__row"><span className="t-review__k">Prioritas</span><span className="t-review__v"><window.TPriority level={prioritas} /></span></div>
              <div className="t-review__row"><span className="t-review__k">Deskripsi</span><span className="t-review__v" style={{ fontWeight: 400 }}>{deskripsi}</span></div>
              <div className="t-review__row"><span className="t-review__k">Lampiran</span><span className="t-review__v" style={{ fontWeight: 400 }}>{lampiran.length ? lampiran.join(', ') : '—'}</span></div>
            </div>
            <div style={{ marginTop: 16 }}>
              <DSw.Alert tone="info" title="Pelaporan tercatat atas nama Anda" icon={<window.TIcon name="user" size={16} />}>
                Berbeda dengan Kritik & Saran, tiket laporan bersifat non-anonim agar admin dapat menghubungi Anda untuk klarifikasi.
              </DSw.Alert>
            </div>
          </div>
        )}
      </div>

      <div className="t-wizard__foot">
        <DSw.Button variant="ghost" onClick={() => step === 0 ? onCancel() : setStep(s => s - 1)}>
          {step === 0 ? 'Batal' : '← Sebelumnya'}
        </DSw.Button>
        {step < 2
          ? <DSw.Button variant={canNext ? 'default' : 'secondary'} onClick={() => canNext && setStep(s => s + 1)}>Lanjut →</DSw.Button>
          : <DSw.Button variant="success" onClick={submit}><window.TIcon name="send" size={15} /> Kirim Tiket</DSw.Button>}
      </div>
    </div>
  );
}

Object.assign(window, { WizardScreen });
