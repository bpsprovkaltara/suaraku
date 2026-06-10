// shell.jsx — Ticketing Hub · shared UI atoms + app/public shells
// Exports: TStatus, TPriority, TCat, Stars, Avatar, PersonaSwitcher, AppShell,
//          PublicShell, useToasts, ToastHost, PERSONAS

/* ---------- Personas (RBAC viewpoints) ---------- */
const PERSONAS = {
  publik:     { id: 'publik',     nama: 'Pengunjung',     rl: 'Tanpa login · publik',      av: '215 16% 47%', inisial: 'PU' },
  pegawai:    { id: 'pegawai',    nama: 'Ahmad Suhardi',  rl: 'Pegawai · Statistik Sosial', av: '214 52% 30%', inisial: 'AS', userId: 'u1' },
  admin_ipds: { id: 'admin_ipds', nama: 'Dewi Lestari',   rl: 'Admin IPDS · Gangguan TI & Aplikasi', av: '214 89% 45%', inisial: 'DL', userId: 'u2', bidang: 'ipds' },
  admin_umum: { id: 'admin_umum', nama: 'Bayu Pratama',   rl: 'Admin Umum · Pengadaan & Sarpras', av: '32 95% 44%', inisial: 'BP', userId: 'u3', bidang: 'umum' },
  superadmin: { id: 'superadmin', nama: 'Rizky Maulana',  rl: 'Super Admin · Bagian Umum', av: '262 72% 52%', inisial: 'RM', userId: 'u5' },
  pimpinan:   { id: 'pimpinan',   nama: 'Drs. Hardiansyah', rl: 'Pimpinan · Kepala BPS Kaltara', av: '175 70% 34%', inisial: 'HD' },
};

/* ---------- Status pill ---------- */
function TStatus({ status, size = 'md' }) {
  const s = window.TICKET_STATUS[status];
  if (!s) return null;
  const pad = size === 'sm' ? '2px 8px' : '3px 10px';
  const fs = size === 'sm' ? 11 : 12;
  return (
    <span className="t-status" style={{ background: `hsl(${s.hsl} / .12)`, color: `hsl(${s.hsl})`, padding: pad, fontSize: fs }}>
      <span className="t-status__dot" style={{ background: `hsl(${s.hsl})` }} />
      {s.label}
    </span>
  );
}

/* ---------- Priority ---------- */
function TPriority({ level }) {
  const p = window.PRIORITY[level];
  if (!p) return null;
  return (
    <span className="t-prio" style={{ color: `hsl(${p.hsl})` }}>
      <span className="t-prio__bar" style={{ background: `hsl(${p.hsl})` }} />
      {p.label}
    </span>
  );
}

/* ---------- Category chip ---------- */
function TCat({ id, withIcon = true }) {
  const c = window.catById(id);
  if (!c) return null;
  const color = window.BIDANG[c.bidang].color;
  return (
    <span className="t-cat">
      {withIcon && <span style={{ color: `hsl(${color})`, display: 'flex' }}><window.TIcon name={c.icon} size={13} /></span>}
      {c.label}
    </span>
  );
}

/* ---------- Stars ---------- */
function Stars({ value = 0, onChange = null, size = 18 }) {
  const [hover, setHover] = React.useState(0);
  const interactive = !!onChange;
  return (
    <span className="t-stars">
      {[1, 2, 3, 4, 5].map(n => {
        const on = (hover || value) >= n;
        return (
          <span key={n}
                className={`t-star${on ? ' is-on' : ''}${interactive ? ' is-interactive' : ''}`}
                onMouseEnter={interactive ? () => setHover(n) : undefined}
                onMouseLeave={interactive ? () => setHover(0) : undefined}
                onClick={interactive ? () => onChange(n) : undefined}>
            <window.TIcon name="star" size={size} style={{ fill: on ? 'currentColor' : 'none' }} />
          </span>
        );
      })}
    </span>
  );
}

/* ---------- Avatar ---------- */
function Avatar({ user, size = 26 }) {
  if (!user) {
    return <span className="t-assignee t-assignee--empty" style={{ width: size, height: size }} title="Belum ditugaskan"><window.TIcon name="user" size={13} /></span>;
  }
  const bidangColor = user.bidang && window.BIDANG[user.bidang] ? window.BIDANG[user.bidang].color : '214 52% 30%';
  return (
    <span className="t-assignee" style={{ width: size, height: size, background: `hsl(${bidangColor})`, fontSize: size * 0.38 }} title={user.nama}>
      {user.inisial}
    </span>
  );
}

/* ---------- Persona switcher ---------- */
function PersonaSwitcher({ current, onChange }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef();
  React.useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const p = PERSONAS[current];
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="persona" onClick={() => setOpen(o => !o)}>
        <span className="persona__dot" style={{ background: `hsl(${p.av})` }} />
        <span style={{ fontSize: 11, color: 'hsl(var(--content-tertiary))' }}>Lihat sebagai</span>
        <span className="persona__lbl">{p.nama}</span>
        <window.TIcon name="chevronDown" size={14} style={{ color: 'hsl(var(--content-tertiary))' }} />
      </button>
      {open && (
        <div className="persona__menu">
          <div className="persona__hint">Berpindah sudut pandang (demo RBAC)</div>
          {Object.values(PERSONAS).map(opt => (
            <div key={opt.id} className={`persona__opt${opt.id === current ? ' is-active' : ''}`}
                 onClick={() => { onChange(opt.id); setOpen(false); }}>
              <span className="persona__av" style={{ background: `hsl(${opt.av})` }}>{opt.inisial}</span>
              <div style={{ flex: 1 }}>
                <div className="persona__nm">{opt.nama}</div>
                <div className="persona__rl">{opt.rl}</div>
              </div>
              {opt.id === current && <span style={{ color: 'hsl(var(--feedback-success))', display: 'flex' }}><window.TIcon name="check" size={16} /></span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Toasts ---------- */
function useToasts() {
  const [toasts, setToasts] = React.useState([]);
  const push = React.useCallback((msg) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400);
  }, []);
  return { toasts, push };
}
function ToastHost({ toasts }) {
  return (
    <div className="t-toasts">
      {toasts.map(t => (
        <div key={t.id} className="t-toast">
          <span style={{ color: 'hsl(var(--sidebar-active))', display: 'flex' }}><window.TIcon name="checkCircle" size={17} /></span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ---------- App shell (authenticated) ---------- */
function AppShell({ persona, onPersona, nav, active, onNav, title, children }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const p = PERSONAS[persona];
  return (
    <div className="thub">
      <div className={`thub-scrim${mobileOpen ? ' is-open' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`thub-side${mobileOpen ? ' is-open' : ''}`}>
        <div className="thub-side__brand">
          <img src="../../assets/bps-logo.png" alt="BPS" />
          <div><div className="nm">Ticketing Hub</div><div className="sb">BPS Kaltara</div></div>
        </div>
        <nav className="thub-side__nav">
          {nav.map((item, i) => item.section
            ? <div key={i} className="thub-side__sect">{item.section}</div>
            : (
              <button key={item.id} className={`thub-nav${active === item.id ? ' is-active' : ''}`} onClick={() => { onNav(item.id); setMobileOpen(false); }}>
                <span className="thub-nav__i"><window.TIcon name={item.icon} size={17} /></span>
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.count != null && <span className="thub-nav__count">{item.count}</span>}
              </button>
            ))}
        </nav>
        <div className="thub-side__foot">
          <div className="thub-user">
            <span className="thub-user__av">{p.inisial}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="thub-user__nm">{p.nama}</div>
              <div className="thub-user__rl">{p.rl}</div>
            </div>
            <span style={{ color: 'rgba(255,255,255,.4)', display: 'flex' }}><window.TIcon name="logOut" size={15} /></span>
          </div>
        </div>
      </aside>
      <div className="thub-main">
        <header className="thub-top">
          <button className="thub-burger" onClick={() => setMobileOpen(true)}><window.TIcon name="inbox" size={20} /></button>
          <div className="thub-top__title">{title}</div>
          <PersonaSwitcher current={persona} onChange={onPersona} />
        </header>
        <main className="thub-content">{children}</main>
      </div>
    </div>
  );
}

/* ---------- Public shell (no login) ---------- */
function PublicShell({ persona, onPersona, children }) {
  return (
    <div className="t-pub">
      <header className="t-pub__top">
        <img src="../../assets/bps-logo.png" alt="BPS" />
        <div className="t-pub__brand"><div className="nm">Ticketing & Feedback Hub</div><div className="sb">BPS Provinsi Kalimantan Utara</div></div>
        <div style={{ marginLeft: 'auto' }}><PersonaSwitcher current={persona} onChange={onPersona} /></div>
      </header>
      {children}
    </div>
  );
}

Object.assign(window, { TStatus, TPriority, TCat, Stars, Avatar, PersonaSwitcher, AppShell, PublicShell, useToasts, ToastHost, PERSONAS });
