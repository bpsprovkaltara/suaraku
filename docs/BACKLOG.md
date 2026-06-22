# Backlog & known gaps

Catatan hal-hal yang **sengaja belum dikerjakan** setelah reviu menyeluruh (2026-06-19). Bukan bug aktif — daftar utang teknis & keputusan tertunda.

## Modul dengan backend penuh tapi tanpa UI

Modul berikut punya stack Clean Architecture lengkap (entity → use case → repo → route API live & auth-guarded → hook react-query) **tetapi tidak ada halaman UI** yang memakainya. Route-nya tetap terlindungi auth, jadi bukan lubang keamanan, hanya kode tak terpakai + permukaan yang harus dirawat.

| Modul | Backend | UI | Catatan |
|-------|---------|----|---------|
| **forum** (komentar/vote/solution) | ✅ `core/use-cases/forum/*`, `api/v1/forum/*`, `api/v1/tickets/[kode]/comments`, `.../vote` | ❌ | Hook `presentation/hooks/use-forum.ts` tak dipakai page mana pun. |
| **webhooks** | ✅ `core/use-cases/webhooks/*`, `api/v1/webhooks/*` | ❌ (page `notifikasi` = coming-soon) | Hook `use-webhooks.ts` tak dipakai. **Belum ada dispatcher** — webhook hanya config tersimpan, tak pernah dipanggil keluar (jadi tak ada risiko SSRF saat ini). |
| **notifications** | ✅ `core/use-cases/notifications/*`, `api/v1/notifications/*` | ❌ | **`CreateNotification` tak pernah dipanggil** di mana pun — sistem notifikasi inert. Tak ada wiring yang men-trigger notifikasi saat event tiket. |
| **kb** (knowledge base) | ✅ `core/use-cases/kb/*`, `api/v1/kb/*` | ❌ (page `kb` = coming-soon) | Hook `use-kb.ts` tak dipakai. |

**Sebelum dianggap fitur**, tiap modul butuh: halaman UI + (untuk notifications) wiring dispatch di use-case tiket yang relevan, dan (untuk webhooks) dispatcher outbound — yang **harus** memitigasi SSRF (allowlist host/skema, blokir alamat internal) sebelum memanggil URL yang dikonfigurasi pengguna.

Opsi yang sempat dipertimbangkan: hapus/strip modul ini. **Keputusan: pertahankan**, ditunda sampai UI dibangun.

## Keamanan & operasional

- **Rate-limit login in-memory** (`infrastructure/auth/login-rate-limit.ts`): state per-proses, reset saat redeploy, tak terbagi antar-instance. Cukup untuk deploy single-instance internal. Untuk multi-instance/serverless → pindahkan ke store bersama (Redis/Postgres).
- **Password seed bersama**: `prisma/seed.ts` memberi password demo sama (`suaraku123`) ke semua akun termasuk SUPERADMIN/PIMPINAN. Aman untuk dev (seed menolak DB prod), tapi **belum ada flow paksa-ganti-password** saat onboarding prod. Tambahkan sebelum go-live.

## Performa

- `PrismaTicketRepository.analyticsOverview` memuat semua event TUTUP + tiket masuk ke memori lalu reduce di JS. Oke di skala BPS (ratusan/ribuan), tak skalabel jangka panjang — pertimbangkan agregasi SQL bila volume tumbuh. (Logika date-math murni sudah diekstrak ke `core/use-cases/tickets/analytics-math.ts` + ada test.)

## UI/UX Overhaul (2026-06-20)

**Design system bump dilewati**: `pnpm up @bpsprovkaltara/design-system@latest` gagal (404 — GITHUB_TOKEN tidak ditemukan di environment). Tetap di versi `^4.2.0`. Untuk bump: set `GITHUB_TOKEN` dengan akses `read:packages` ke repo `bpsprovkaltara`, lalu jalankan `pnpm up @bpsprovkaltara/design-system@latest`.

**Notifikasi — perlu wiring backend**: Tombol notifikasi (bell) di top bar sudah ada (dropdown empty-state "Belum ada notifikasi"). Backend notifikasi (`core/use-cases/notifications/`, `api/v1/notifications/`) sudah lengkap tapi tidak pernah dipanggil — `CreateNotification` tak di-trigger dari event tiket mana pun. Untuk menghubungkan:
1. Panggil `CreateNotification` di use-case yang relevan (misalnya: tiket ditugaskan, tiket diselesaikan).
2. Buat hook `use-notifications.ts` di `presentation/hooks/` yang poll/subscribe ke `GET /api/v1/notifications`.
3. Sambungkan ke state `notifOpen` di `app-shell.tsx` (badge count + daftar notifikasi di dropdown).
4. Opsional: gunakan WebSocket/SSE untuk real-time push.
