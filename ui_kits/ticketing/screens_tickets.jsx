// screens_tickets.jsx — Tiket Saya (pegawai) + shared TicketDetail. Exports: MyTicketsScreen, TicketDetail

const DSt = window.BPSKaltaraDesignSystem_4c3941;

/* ---------------- Resolve-with-KB modal ---------------- */
function KBResolveModal({ ticket, onCancel, onConfirm }) {
  const [mode, setMode] = React.useState('cari'); // 'cari' | 'baru'
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState(null);
  const [judul, setJudul] = React.useState(ticket.judul);
  const [solusi, setSolusi] = React.useState('');
  const cat = window.catById(ticket.kategori);
  const results = q.trim()
    ? window.FAQ.filter(f => (f.q + f.a + f.tag).toLowerCase().includes(q.toLowerCase()))
    : window.FAQ.filter(f => f.kategori === ticket.kategori);
  const canConfirm = mode === 'cari' ? !!sel : (judul.trim() && solusi.trim());
  const confirm = () => {
    if (!canConfirm) return;
    if (mode === 'cari') onConfirm({ mode: 'existing', id: sel });
    else onConfirm({ mode: 'new', judul: judul.trim(), solusi: solusi.trim() });
  };
  return (
    <div className="t-modal-scrim" onClick={onCancel}>
      <div className="t-modal" onClick={e => e.stopPropagation()}>
        <div className="t-modal__head">
          <span className="ic"><window.TIcon name="book" size={20} /></span>
          <div style={{ flex: 1 }}>
            <h3>Dokumentasikan solusi sebelum menyelesaikan</h3>
            <p>Setiap tiket yang diselesaikan wajib terkait dengan artikel Knowledge Base — kaitkan artikel yang sudah ada, atau buat yang baru.</p>
          </div>
          <button className="t-modal__x" onClick={onCancel}><window.TIcon name="x" size={18} /></button>
        </div>
        <div className="t-modal__body">
          <div className="t-seg">
            <button className={mode === 'cari' ? 'is-on' : ''} onClick={() => setMode('cari')}><window.TIcon name="search" size={14} /> Kaitkan yang ada</button>
            <button className={mode === 'baru' ? 'is-on' : ''} onClick={() => setMode('baru')}><window.TIcon name="plus" size={14} /> Buat baru</button>
          </div>
          {mode === 'cari' ? (
            <React.Fragment>
              <div style={{ marginBottom: 12 }}>
                <DSt.Input icon={<window.TIcon name="search" size={14} />} placeholder="Cari artikel knowledge base…" value={q} onChange={e => setQ(e.target.value)} />
              </div>
              {results.length === 0
                ? <div className="t-kbempty">Tidak ada artikel yang cocok. Beralih ke “Buat baru” untuk mendokumentasikan solusi.</div>
                : results.map(f => (
                  <div key={f.id} className={`t-kbresult${sel === f.id ? ' is-sel' : ''}`} onClick={() => setSel(f.id)}>
                    <span className="t-kbradio" />
                    <div><h5>{f.q}</h5><p>{window.catById(f.kategori)?.label} · {f.tag}</p></div>
                  </div>
                ))}
            </React.Fragment>
          ) : (
            <React.Fragment>
              <div className="t-field"><label className="label">Judul artikel</label><DSt.Input value={judul} onChange={e => setJudul(e.target.value)} /></div>
              <div className="t-field"><label className="label">Kategori</label><div><window.TCat id={ticket.kategori} /></div></div>
              <div className="t-field" style={{ marginBottom: 0 }}><label className="label">Solusi / langkah penyelesaian</label><textarea className="t-textarea" placeholder="Tuliskan langkah penyelesaian agar dapat dipakai ulang oleh pegawai lain…" value={solusi} onChange={e => setSolusi(e.target.value)} /></div>
            </React.Fragment>
          )}
        </div>
        <div className="t-modal__foot">
          <DSt.Button variant="ghost" onClick={onCancel}>Batal</DSt.Button>
          <DSt.Button variant="success" disabled={!canConfirm} onClick={confirm}><window.TIcon name="check" size={15} /> Selesaikan Tiket</DSt.Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Employee: list of own tickets ---------------- */
function MyTicketsScreen({ userId, onOpen, onCreate }) {
  const [filter, setFilter] = React.useState('semua');
  const mine = window.TICKETS.filter(t => t.pelapor === userId);
  const filters = [
    { id: 'semua', label: 'Semua', n: mine.length },
    { id: 'aktif', label: 'Aktif', n: mine.filter(t => !['ditutup'].includes(t.status)).length },
    { id: 'selesai', label: 'Selesai', n: mine.filter(t => ['selesai', 'ditutup'].includes(t.status)).length },
  ];
  const shown = mine.filter(t => filter === 'semua' ? true : filter === 'aktif' ? !['ditutup'].includes(t.status) : ['selesai', 'ditutup'].includes(t.status));

  return (
    <div>
      <div className="t-pagehead" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1>Tiket Saya</h1>
          <p>Pantau laporan yang Anda buat dan berikan konfirmasi penutupan.</p>
        </div>
        <DSt.Button onClick={onCreate}><window.TIcon name="plus" size={16} /> Buat Tiket</DSt.Button>
      </div>
      <div className="t-tabs" style={{ marginBottom: 16 }}>
        {filters.map(f => (
          <button key={f.id} className={`t-tab${filter === f.id ? ' is-active' : ''}`} onClick={() => setFilter(f.id)}>
            {f.label} <span className="t-tab__c">{f.n}</span>
          </button>
        ))}
      </div>
      {shown.length === 0
        ? <div className="t-empty">Tidak ada tiket pada kategori ini.</div>
        : (
          <div className="t-tklist">
            {shown.map(t => (
              <div key={t.id} className="t-tkcard" onClick={() => onOpen(t.id)}>
                <div className="t-tkcard__main">
                  <div className="t-tkcard__id">{t.id}</div>
                  <div className="t-tkcard__title">{t.judul}</div>
                  <div className="t-tkcard__meta">
                    <window.TStatus status={t.status} size="sm" />
                    <window.TCat id={t.kategori} />
                    {t.status === 'selesai' && <DSt.Badge variant="warning">Perlu konfirmasi Anda</DSt.Badge>}
                    {t.rating && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><window.Stars value={t.rating} size={13} /></span>}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                  <span className="t-tkcard__time">{window.formatRelative(t.diperbarui)}</span>
                  <window.TIcon name="chevronRight" size={16} style={{ color: 'hsl(var(--content-tertiary))' }} />
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

/* ---------------- Shared ticket detail ---------------- */
function TicketDetail({ ticketId, persona, onBack, onToast }) {
  const base = window.TICKETS.find(t => t.id === ticketId);
  const [ticket, setTicket] = React.useState(base);
  const [reply, setReply] = React.useState('');
  const [rating, setRating] = React.useState(0);
  const [review, setReview] = React.useState('');
  const [resolving, setResolving] = React.useState(false);
  React.useEffect(() => { setTicket(window.TICKETS.find(t => t.id === ticketId)); }, [ticketId]);
  if (!ticket) return <div className="t-empty">Tiket tidak ditemukan.</div>;

  const p = window.PERSONAS[persona];
  const isAdmin = persona.startsWith('admin') || persona === 'superadmin';
  const isOwner = p.userId === ticket.pelapor;
  const pelapor = window.userById(ticket.pelapor);
  const assignee = window.userById(ticket.assignee);

  const addEvent = (tipe, teks, patch = {}) => {
    setTicket(prev => ({ ...prev, ...patch, diperbarui: new Date().toISOString(),
      riwayat: [...prev.riwayat, { t: new Date().toISOString(), who: p.userId || 'sys', tipe, teks }] }));
  };
  const changeStatus = (st) => { addEvent('status', `Status diubah menjadi ${window.TICKET_STATUS[st].label}.`, { status: st }); onToast(`Status tiket diubah → ${window.TICKET_STATUS[st].label}`); };
  const sendReply = () => { if (!reply.trim()) return; addEvent('komentar', reply.trim()); setReply(''); onToast('Balasan terkirim'); };
  const closeWithRating = () => { addEvent('tutup', `Pelapor menutup tiket dengan rating ${rating}.`, { status: 'ditutup', rating, ulasan: review }); onToast('Terima kasih atas penilaian Anda'); };

  const resolveWithKB = (kb) => {
    let kbId, kbTitle;
    if (kb.mode === 'new') {
      kbId = 'kb' + Math.random().toString(36).slice(2, 7);
      window.FAQ.unshift({ id: kbId, kategori: ticket.kategori, q: kb.judul, a: kb.solusi, tag: 'Dari ' + ticket.id, populer: false, baru: true });
      kbTitle = kb.judul;
    } else {
      kbId = kb.id; kbTitle = window.FAQ.find(f => f.id === kbId)?.q;
    }
    setResolving(false);
    addEvent('status', `Status diubah menjadi Selesai. Solusi didokumentasikan di KB: “${kbTitle}”.`, { status: 'selesai', kbId });
    onToast('Tiket diselesaikan & solusi tersimpan di Knowledge Base');
  };

  const nextStatuses = { baru: 'diproses', diproses: 'selesai', tertunda: 'diproses' };
  const tlIcon = (tipe) => tipe === 'buat' ? 'plus' : tipe === 'tutup' ? 'check' : tipe === 'status' ? 'clock' : 'message';

  return (
    <div>
      <button className="t-back" onClick={onBack}><window.TIcon name="arrowLeft" size={16} /> Kembali</button>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 4 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'hsl(var(--content-tertiary))' }}>{ticket.id}</span>
            <window.TStatus status={ticket.status} />
          </div>
          <h1 style={{ fontSize: 21, fontWeight: 700, color: 'hsl(var(--content-primary))', margin: 0, letterSpacing: '-.01em' }}>{ticket.judul}</h1>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 9, alignItems: 'center', marginBottom: 22, flexWrap: 'wrap' }}>
        <window.TCat id={ticket.kategori} />
        <window.TPriority level={ticket.prioritas} />
        <span className="t-dot-sep" />
        <span style={{ fontSize: 12.5, color: 'hsl(var(--content-tertiary))' }}>Dibuat {window.formatDate(ticket.dibuat, true)}</span>
      </div>

      <div className="t-detail">
        {/* main column */}
        <div>
          {/* original report */}
          <div className="t-panel" style={{ padding: 0, marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid hsl(var(--border-subtle))', background: 'hsl(var(--surface-sunken))' }}>
              <window.Avatar user={pelapor} size={28} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{pelapor?.nama}</span>
                <span style={{ fontSize: 12, color: 'hsl(var(--content-tertiary))' }}> membuka laporan ini</span>
              </div>
              <span style={{ fontSize: 11.5, color: 'hsl(var(--content-tertiary))' }}>{window.formatRelative(ticket.dibuat)}</span>
            </div>
            <div style={{ padding: '16px 18px', fontSize: 14, lineHeight: 1.6, color: 'hsl(var(--content-primary))' }}>{ticket.deskripsi}</div>
          </div>

          {ticket.kbId && (() => {
            const art = window.FAQ.find(f => f.id === ticket.kbId);
            if (!art) return null;
            return (
              <div className="t-kblink">
                <span className="t-kblink__ic"><window.TIcon name="book" size={17} /></span>
                <div style={{ flex: 1 }}>
                  <div className="t-kblink__k">Solusi terdokumentasi · Knowledge Base</div>
                  <div className="t-kblink__t">{art.q}</div>
                </div>
                {art.baru && <DSt.Badge variant="success">Baru</DSt.Badge>}
              </div>
            );
          })()}

          {/* timeline */}
          <div className="t-meta-row__k" style={{ marginBottom: 14 }}>Riwayat penanganan</div>
          <div className="t-timeline">
            {ticket.riwayat.map((r, i) => {
              const who = window.userById(r.who);
              return (
                <div className="t-tl" key={i}>
                  <span className="t-tl__dot" style={r.tipe === 'tutup' ? { borderColor: 'hsl(var(--feedback-success))', color: 'hsl(var(--feedback-success))' } : {}}><window.TIcon name={tlIcon(r.tipe)} size={13} /></span>
                  <div className="t-tl__head"><span className="t-tl__who">{who?.nama || 'Sistem'}</span> {r.tipe === 'komentar' ? 'menulis' : ''}</div>
                  <div className="t-tl__time">{window.formatDate(r.t, true)}</div>
                  {r.tipe === 'komentar'
                    ? <div className="t-tl__body">{r.teks}</div>
                    : <div style={{ fontSize: 13, color: 'hsl(var(--content-secondary))', marginTop: 3 }}>{r.teks}</div>}
                </div>
              );
            })}
          </div>

          {/* employee: close + rating when resolved */}
          {isOwner && ticket.status === 'selesai' && (
            <div className="t-replybox" style={{ borderColor: 'hsl(var(--feedback-success))' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'hsl(var(--content-primary))' }}>Tiket telah diselesaikan admin</div>
              <div style={{ fontSize: 13, color: 'hsl(var(--content-secondary))' }}>Beri penilaian dan konfirmasi untuk menutup tiket.</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Penilaian:</span>
                <window.Stars value={rating} onChange={setRating} size={24} />
              </div>
              <textarea className="t-textarea" style={{ minHeight: 70 }} placeholder="Ulasan singkat (opsional)…" value={review} onChange={e => setReview(e.target.value)} />
              <DSt.Button variant="success" disabled={!rating} onClick={closeWithRating}><window.TIcon name="check" size={15} /> Konfirmasi & Tutup Tiket</DSt.Button>
            </div>
          )}

          {/* closed: show rating */}
          {ticket.status === 'ditutup' && ticket.rating && (
            <div className="t-replybox" style={{ background: 'hsl(var(--feedback-success-bg))', borderColor: 'hsl(var(--feedback-success))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <window.Stars value={ticket.rating} size={20} />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--content-primary))' }}>{ticket.rating}/5 dari pelapor</span>
              </div>
              {ticket.ulasan && <div style={{ fontSize: 13.5, color: 'hsl(var(--content-primary))', fontStyle: 'italic' }}>"{ticket.ulasan}"</div>}
            </div>
          )}

          {/* admin/owner: reply box */}
          {(isAdmin || isOwner) && !['ditutup'].includes(ticket.status) && (
            <div className="t-replybox">
              <textarea className="t-textarea" style={{ minHeight: 80 }} placeholder={isAdmin ? 'Tulis balasan untuk pelapor…' : 'Tambahkan komentar atau informasi…'} value={reply} onChange={e => setReply(e.target.value)} />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <DSt.Button variant={reply.trim() ? 'default' : 'secondary'} onClick={sendReply}><window.TIcon name="send" size={15} /> Kirim Balasan</DSt.Button>
              </div>
            </div>
          )}
        </div>

        {/* sidebar */}
        <div className="t-meta-card">
          <div className="t-meta-row">
            <div className="t-meta-row__k">Status</div>
            <window.TStatus status={ticket.status} />
            <div style={{ fontSize: 11.5, color: 'hsl(var(--content-tertiary))', marginTop: 6 }}>{window.TICKET_STATUS[ticket.status].desc}</div>
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Pelapor</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><window.Avatar user={pelapor} size={24} /><span style={{ fontSize: 13, fontWeight: 500 }}>{pelapor?.nama}</span></div>
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Ditugaskan kepada</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <window.Avatar user={assignee} size={24} />
              <span style={{ fontSize: 13, fontWeight: 500, color: assignee ? 'hsl(var(--content-primary))' : 'hsl(var(--content-tertiary))' }}>{assignee ? assignee.nama : 'Belum ditugaskan'}</span>
            </div>
            {isAdmin && !assignee && (
              <button className="t-link" style={{ fontSize: 12, marginTop: 8, background: 'none', border: 'none', padding: 0 }} onClick={() => { addEvent('status', `Tiket ditugaskan kepada ${p.nama}.`, { assignee: p.userId }); onToast('Tiket ditugaskan kepada Anda'); }}>
                + Tugaskan ke saya
              </button>
            )}
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Kategori</div>
            <window.TCat id={ticket.kategori} />
            <div style={{ fontSize: 11.5, color: 'hsl(var(--content-tertiary))', marginTop: 6 }}>Ditangani Admin {window.BIDANG[window.catById(ticket.kategori).bidang].label}</div>
          </div>

          {/* admin status controls */}
          {isAdmin && !['ditutup', 'selesai'].includes(ticket.status) && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Tindakan admin</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {nextStatuses[ticket.status] && (
                  nextStatuses[ticket.status] === 'selesai'
                    ? <DSt.Button size="sm" onClick={() => setResolving(true)}><window.TIcon name="check" size={14} /> Tandai Selesai</DSt.Button>
                    : <DSt.Button size="sm" onClick={() => changeStatus(nextStatuses[ticket.status])}>Tandai {window.TICKET_STATUS[nextStatuses[ticket.status]].label}</DSt.Button>
                )}
                {ticket.status !== 'tertunda' && <DSt.Button size="sm" variant="outline" onClick={() => changeStatus('tertunda')}>Tunda</DSt.Button>}
              </div>
            </div>
          )}
          {isAdmin && ticket.status === 'selesai' && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Tindakan admin</div>
              <div style={{ fontSize: 12, color: 'hsl(var(--content-secondary))' }}>Menunggu konfirmasi & penilaian dari pelapor.</div>
            </div>
          )}
        </div>
      </div>
      {resolving && <KBResolveModal ticket={ticket} onCancel={() => setResolving(false)} onConfirm={resolveWithKB} />}
    </div>
  );
}

Object.assign(window, { MyTicketsScreen, TicketDetail });
