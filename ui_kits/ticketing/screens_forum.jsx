// screens_forum.jsx — Forum Tiket (komunitas ala StackOverflow). Exports: ForumScreen

const DSf = window.BPSKaltaraDesignSystem_4c3941;

function BidangChip({ bidang, active = false, onClick = null, asFilter = false }) {
  const b = window.BIDANG[bidang];
  if (!b) return null;
  const style = asFilter
    ? (active
        ? { background: `hsl(${b.color})`, color: '#fff', borderColor: `hsl(${b.color})` }
        : { background: `hsl(${b.color} / .1)`, color: `hsl(${b.color})`, borderColor: 'transparent' })
    : { background: `hsl(${b.color} / .12)`, color: `hsl(${b.color})` };
  return <span className="t-bidang-chip" style={style} onClick={onClick}>{b.label}</span>;
}

function RoleTag({ user, isPic }) {
  if (!user) return null;
  if (isPic) return <span className="t-pic-badge" style={{ background: 'hsl(var(--feedback-success-bg))', color: 'hsl(var(--feedback-success))' }}><window.TIcon name="award" size={11} /> PIC</span>;
  if (user.role === 'admin') { const b = window.BIDANG[user.bidang]; return <span className="t-pic-badge" style={{ background: `hsl(${b.color} / .12)`, color: `hsl(${b.color})` }}>Admin {b.label}</span>; }
  if (user.role === 'superadmin') return <span className="t-pic-badge" style={{ background: 'hsl(262 72% 52% / .12)', color: 'hsl(262 72% 52%)' }}>Super Admin</span>;
  return null;
}

const metaOf = (id) => window.FORUM_META[id] || { votes: 2, views: 40 };

function ForumScreen({ me, onToast }) {
  const [openId, setOpenId] = React.useState(null);
  const [sort, setSort] = React.useState('populer');
  const [q, setQ] = React.useState('');
  const [bidang, setBidang] = React.useState('semua');
  // overlays for interactivity
  const [threads, setThreads] = React.useState(() => {
    const o = {}; Object.keys(window.DISCUSSIONS).forEach(k => { o[k] = window.DISCUSSIONS[k].map(c => ({ ...c })); });
    return o;
  });
  const [tvotes, setTvotes] = React.useState({});   // ticket id -> bool (voted)
  const [cvotes, setCvotes] = React.useState({});   // `${tid}:${cid}` -> bool
  const [reply, setReply] = React.useState('');

  const thread = (id) => threads[id] || [];
  const ticketVotes = (id) => metaOf(id).votes + (tvotes[id] ? 1 : 0);

  const voteTicket = (id) => { setTvotes(v => ({ ...v, [id]: !v[id] })); };
  const voteComment = (tid, cid) => {
    const key = `${tid}:${cid}`; const add = cvotes[key] ? -1 : 1;
    setCvotes(v => ({ ...v, [key]: !v[key] }));
    setThreads(t => ({ ...t, [tid]: t[tid].map(c => c.id === cid ? { ...c, votes: c.votes + add } : c) }));
  };
  const postReply = (tid) => {
    if (!reply.trim()) return;
    const c = { id: 'n' + Date.now(), who: me.id, t: new Date().toISOString(), teks: reply.trim(), votes: 0, solusi: false, mine: true };
    setThreads(t => ({ ...t, [tid]: [...(t[tid] || []), c] }));
    setReply(''); onToast('Balasan Anda ditambahkan ke diskusi');
  };

  /* ----- list view ----- */
  if (!openId) {
    let rows = window.TICKETS.slice();
    if (bidang !== 'semua') rows = rows.filter(t => window.catById(t.kategori).bidang === bidang);
    if (q.trim()) rows = rows.filter(t => (t.judul + t.deskripsi + t.id).toLowerCase().includes(q.toLowerCase()));
    const answered = (id) => thread(id).some(c => c.solusi);
    if (sort === 'populer') rows.sort((a, b) => ticketVotes(b.id) - ticketVotes(a.id));
    else if (sort === 'baru') rows.sort((a, b) => new Date(b.dibuat) - new Date(a.dibuat));
    else if (sort === 'jawab') rows.sort((a, b) => (thread(a.id).length ? 1 : 0) - (thread(b.id).length ? 1 : 0));

    return (
      <div>
        <div className="t-pagehead">
          <span className="t-eyebrow">Komunitas</span>
          <h1>Forum Tiket</h1>
          <p>Seluruh tiket terbuka untuk semua pegawai. Saling membantu, berbagi solusi, dan berikan masukan layaknya forum tanya-jawab.</p>
        </div>

        <div className="t-issbar" style={{ borderRadius: 'var(--radius-lg)', border: '1px solid hsl(var(--border-subtle))', marginBottom: 16 }}>
          <div className="t-tabs">
            {[['populer', 'Terpopuler'], ['baru', 'Terbaru'], ['jawab', 'Belum terjawab']].map(([k, l]) => (
              <button key={k} className={`t-tab${sort === k ? ' is-active' : ''}`} onClick={() => setSort(k)}>{l}</button>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ position: 'relative', width: 230 }}>
            <DSf.Input icon={<window.TIcon name="search" size={14} />} placeholder="Cari topik atau tiket…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>

        <div className="t-forum-bidang">
          <span className="t-bidang-chip" style={bidang === 'semua' ? { background: 'hsl(var(--brand-primary))', color: '#fff' } : { background: 'hsl(var(--surface-sunken))', color: 'hsl(var(--content-secondary))' }} onClick={() => setBidang('semua')}>Semua bidang</span>
          {Object.keys(window.BIDANG).map(bk => <BidangChip key={bk} bidang={bk} asFilter active={bidang === bk} onClick={() => setBidang(bk)} />)}
        </div>

        {rows.length === 0
          ? <div className="t-empty">Tidak ada tiket yang cocok.</div>
          : rows.map(t => {
            const n = thread(t.id).length;
            const solved = thread(t.id).some(c => c.solusi);
            const asker = window.userById(t.pelapor);
            return (
              <div key={t.id} className="t-forum-row" onClick={() => { setOpenId(t.id); setReply(''); }}>
                <div className="t-forum-stats">
                  <div className="st"><b>{ticketVotes(t.id)}</b><span>suara</span></div>
                  <div className={`st${solved ? ' has' : ''}`}><b>{n}</b><span>balasan</span></div>
                  <div className="st muted"><b>{metaOf(t.id).views}</b><span>dilihat</span></div>
                </div>
                <div className="t-forum-main">
                  <div className="t-forum-title">{t.judul}</div>
                  <div className="t-forum-snip">{t.deskripsi}</div>
                  <div className="t-forum-tags">
                    <window.TCat id={t.kategori} />
                    <BidangChip bidang={window.catById(t.kategori).bidang} />
                    <window.TStatus status={t.status} size="sm" />
                    <span className="t-forum-asker"><window.Avatar user={asker} size={20} /> <b>{asker?.nama}</b> · {window.formatRelative(t.dibuat)}</span>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    );
  }

  /* ----- detail view ----- */
  const t = window.TICKETS.find(x => x.id === openId);
  const asker = window.userById(t.pelapor);
  const answers = thread(openId).slice().sort((a, b) => (b.solusi - a.solusi) || (b.votes - a.votes));

  return (
    <div style={{ maxWidth: 860 }}>
      <button className="t-back" onClick={() => setOpenId(null)}><window.TIcon name="arrowLeft" size={16} /> Kembali ke forum</button>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, justifyContent: 'space-between', borderBottom: '1px solid hsl(var(--border-subtle))', paddingBottom: 16, marginBottom: 18 }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'hsl(var(--content-primary))', margin: 0, letterSpacing: '-.01em', lineHeight: 1.25 }}>{t.judul}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, fontSize: 12, color: 'hsl(var(--content-tertiary))', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><window.Avatar user={asker} size={20} /> <b style={{ color: 'hsl(var(--content-secondary))' }}>{asker?.nama}</b> bertanya {window.formatRelative(t.dibuat)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><window.TIcon name="eye" size={13} /> {metaOf(openId).views} dilihat</span>
            <window.TStatus status={t.status} size="sm" />
          </div>
        </div>
      </div>

      {/* question */}
      <div className="t-qa">
        <div className="t-vote">
          <button className={tvotes[openId] ? 'is-voted' : ''} onClick={() => voteTicket(openId)} title="Dukung pertanyaan ini"><window.TIcon name="caretUp" size={18} /></button>
          <b>{ticketVotes(openId)}</b>
        </div>
        <div className="t-qbody">
          <p style={{ margin: 0 }}>{t.deskripsi}</p>
          <div className="t-forum-tags" style={{ marginTop: 16 }}>
            <window.TCat id={t.kategori} />
            <BidangChip bidang={window.catById(t.kategori).bidang} />
            <window.TPriority level={t.prioritas} />
          </div>
        </div>
      </div>

      <div className="t-answers-head">{answers.length} Balasan &amp; Diskusi</div>

      {answers.map(c => {
        const who = window.userById(c.who) || me;
        const isPic = c.who === t.assignee;
        const key = `${openId}:${c.id}`;
        return (
          <div key={c.id} className={`t-answer${c.solusi ? ' is-solusi' : ''}`}>
            <div className="t-vote t-vote--sm">
              <button className={cvotes[key] ? 'is-voted' : ''} onClick={() => voteComment(openId, c.id)} title="Dukung balasan ini"><window.TIcon name="caretUp" size={15} /></button>
              <b>{c.votes}</b>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              {c.solusi && <div className="t-solusi-badge"><window.TIcon name="checkCircle" size={14} /> Solusi diterima</div>}
              <div className="t-qbody" style={{ fontSize: 14 }}>{c.teks}</div>
              <div className="t-answer__foot">
                <RoleTag user={who} isPic={isPic} />
                <div className="t-ansauthor">
                  <window.Avatar user={who} size={26} />
                  <div><div className="nm">{who?.nama}{c.mine ? ' (Anda)' : ''}</div><div className="rl">{window.formatRelative(c.t)}</div></div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* composer */}
      <div className="t-composer">
        <div className="t-composer__head"><window.TIcon name="messageCircle" size={16} /> Tambahkan balasan Anda</div>
        <textarea className="t-textarea" style={{ minHeight: 90 }} placeholder="Bagikan solusi, pengalaman, atau masukan Anda untuk membantu rekan kerja…" value={reply} onChange={e => setReply(e.target.value)} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontSize: 11.5, color: 'hsl(var(--content-tertiary))', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <window.Avatar user={me} size={22} /> Membalas sebagai <b style={{ color: 'hsl(var(--content-secondary))' }}>{me.nama}</b>
          </span>
          <DSf.Button variant={reply.trim() ? 'default' : 'secondary'} onClick={() => postReply(openId)}><window.TIcon name="send" size={15} /> Kirim Balasan</DSf.Button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ForumScreen });
