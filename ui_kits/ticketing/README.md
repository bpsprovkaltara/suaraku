# Ticketing & Feedback Hub — UI Kit

Interactive, responsive recreation of the **BPS Kaltara Ticketing & Feedback
Hub** — an internal helpdesk with role-based access (RBAC), a step-by-step
reporting wizard, a GitHub-Issues-style admin inbox, a knowledge base, and a
zero-knowledge anonymous feedback channel. Built entirely on the BPS Kaltara
design system.

## Run
Open `index.html`. Use the **"Lihat sebagai"** persona switcher (top-right) to
move between RBAC viewpoints — the whole app (sidebar, screens, permissions)
adapts. State persists in `localStorage`.

## Personas
| Persona | Sees |
|---|---|
| **Pengunjung** (no login) | Public hub → Buat Tiket (wizard), Lacak Tiket, **Kritik & Saran Anonim**, FAQ |
| **Ahmad — Pegawai** | Tiket Saya (list + detail + **rating penutupan**), Buat Tiket, Knowledge Base, Kritik & Saran |
| **Dewi — Admin IPDS** | Kotak Masuk (Gangguan TI & Aplikasi) + detail with status/assignee controls |
| **Bayu — Admin Umum** | Kotak Masuk (Pengadaan & Sarpras) |
| **Rizky — Super Admin** | All inboxes + **Manajemen Pengguna** + **Manajemen Kategori** |

## PRD coverage
- **RBAC** — 4 roles + anonymous session, enforced through the persona model.
- **Wizard pelaporan** — 3 steps (kategori → detail → tinjau), auto-routes to the handling bidang.
- **Enhanced table admin view** (GitHub Issues style) — tabs (Terbuka/Ditutup), search, category filter, assignee avatars, status & priority.
- **Ticket detail** — original report, handling timeline, reply box, assignee, admin status transitions (Baru → Diproses → Selesai / Tertunda).
- **Rating & feedback** — 1–5 stars + review on resolved tickets, shown after closure.
- **Knowledge Base / FAQ** — searchable, category-filtered, accordion.
- **Anonymous Kritik & Saran** — zero-knowledge: no login, no identity, no IP, no device trace; explicit privacy banner; no ticket number issued.

## Files
| File | Role |
|---|---|
| `index.html` | Shell, persona+screen router, toast host |
| `data.jsx` | Icons (Lucide), mock tickets/users/categories/FAQ, status config, helpers |
| `shell.jsx` | Shared atoms (TStatus, TPriority, Stars, Avatar, PersonaSwitcher) + App/Public shells |
| `screens_public.jsx` | Beranda hub + Lacak Tiket |
| `screens_anon.jsx` | Kritik & Saran anonim |
| `screens_wizard.jsx` | Buat tiket (3-step wizard) |
| `screens_tickets.jsx` | Tiket Saya + shared TicketDetail (timeline, rating, admin controls) |
| `screens_admin.jsx` | Admin inbox (enhanced table) |
| `screens_kb.jsx` | Knowledge Base / FAQ |
| `screens_superadmin.jsx` | Manajemen Pengguna & Kategori |
| `ticketing.css` | App chrome, built on design tokens |

## Notes
- Composes DS components (`Button`, `Input`, `Badge`, `Alert`, `KpiCard`) from `window.BPSKaltaraDesignSystem_4c3941`.
- **Not yet built** (PRD modules deferred — say the word): Dashboard Analitik Pimpinan, Kanban board variant, Notifikasi/Webhook gateway config.
