// screens_superadmin.jsx — Manajemen User & Kategori. Exports: ManageUsersScreen, ManageCatsScreen

const DSsa = window.BPSKaltaraDesignSystem_4c3941;

const ROLE_META = {
  pegawai:    { label: 'Pegawai',     hsl: '215 16% 47%' },
  admin:      { label: 'Admin Bidang', hsl: '214 89% 45%' },
  superadmin: { label: 'Super Admin', hsl: '262 72% 52%' },
};

function ManageUsersScreen({ onToast }) {
  const [q, setQ] = React.useState('');
  let users = window.USERS;
  if (q.trim()) users = users.filter(u => (u.nama + u.nip + u.bidang).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="t-pagehead" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div><h1>Manajemen Pengguna</h1><p>Kelola akun pegawai dan admin beserta perannya (RBAC).</p></div>
        <DSsa.Button onClick={() => onToast('Form tambah pengguna (demo)')}><window.TIcon name="plus" size={16} /> Tambah Pengguna</DSsa.Button>
      </div>
      <div style={{ maxWidth: 300, marginBottom: 16 }}>
        <DSsa.Input icon={<window.TIcon name="search" size={14} />} placeholder="Cari nama atau NIP…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <table className="t-mtable">
        <thead><tr><th>Nama</th><th>NIP</th><th>Unit / Bidang</th><th>Peran</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>
          {users.map(u => {
            const rm = ROLE_META[u.role];
            const bidangLabel = u.role === 'admin' ? `Admin ${window.BIDANG[u.bidang]?.label || u.bidang}` : u.bidang;
            return (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 30, height: 30, borderRadius: '50%', background: `hsl(${rm.hsl} / .14)`, color: `hsl(${rm.hsl})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{u.inisial}</span>
                    <span style={{ fontWeight: 600 }}>{u.nama}</span>
                  </div>
                </td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'hsl(var(--content-secondary))' }}>{u.nip}</td>
                <td style={{ color: 'hsl(var(--content-secondary))' }}>{bidangLabel}</td>
                <td><span className="t-rolebadge" style={{ background: `hsl(${rm.hsl} / .12)`, color: `hsl(${rm.hsl})` }}><window.TIcon name={u.role === 'pegawai' ? 'user' : 'shield'} size={12} />{rm.label}</span></td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button className="t-iconbtn-sm" onClick={() => onToast(`Edit ${u.nama} (demo)`)} style={iconBtn}><window.TIcon name="edit" size={15} /></button>
                    <button className="t-iconbtn-sm" onClick={() => onToast(`Nonaktifkan ${u.nama} (demo)`)} style={iconBtn}><window.TIcon name="trash" size={15} /></button>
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

function ManageCatsScreen({ onToast }) {
  return (
    <div>
      <div className="t-pagehead" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div><h1>Manajemen Kategori</h1><p>Atur kategori tiket dan bidang penanggung jawabnya.</p></div>
        <DSsa.Button onClick={() => onToast('Form tambah kategori (demo)')}><window.TIcon name="plus" size={16} /> Tambah Kategori</DSsa.Button>
      </div>
      <table className="t-mtable">
        <thead><tr><th>Kategori</th><th>Deskripsi</th><th>Ditangani Bidang</th><th>Tiket Aktif</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>
          {window.CATEGORIES.map(c => {
            const b = window.BIDANG[c.bidang];
            const aktif = window.TICKETS.filter(t => t.kategori === c.id && t.status !== 'ditutup').length;
            return (
              <tr key={c.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: `hsl(${b.color} / .12)`, color: `hsl(${b.color})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><window.TIcon name={c.icon} size={17} /></span>
                    <span style={{ fontWeight: 600 }}>{c.label}</span>
                  </div>
                </td>
                <td style={{ color: 'hsl(var(--content-secondary))' }}>{c.desc}</td>
                <td><span className="t-rolebadge" style={{ background: `hsl(${b.color} / .12)`, color: `hsl(${b.color})` }}>Admin {b.label}</span></td>
                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{aktif}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button onClick={() => onToast(`Edit kategori ${c.label} (demo)`)} style={iconBtn}><window.TIcon name="edit" size={15} /></button>
                    <button onClick={() => onToast(`Hapus kategori ${c.label} (demo)`)} style={iconBtn}><window.TIcon name="trash" size={15} /></button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ marginTop: 16 }}>
        <DSsa.Alert tone="info" title="Tentang pemetaan bidang" icon={<window.TIcon name="shield" size={16} />}>
          Setiap kategori otomatis meneruskan tiket ke admin bidang terkait. IPDS menangani Gangguan TI & Permintaan Aplikasi; Umum menangani Pengadaan & Sarana/Prasarana.
        </DSsa.Alert>
      </div>
    </div>
  );
}

const iconBtn = { background: 'none', border: '1px solid hsl(var(--border-subtle))', borderRadius: 'var(--radius-sm)', padding: 5, cursor: 'pointer', color: 'hsl(var(--content-secondary))', display: 'inline-flex' };

Object.assign(window, { ManageUsersScreen, ManageCatsScreen });
