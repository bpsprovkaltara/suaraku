# Backlog & known gaps

Diperbarui 2026-07-19 setelah patch SSRF update webhook, orphan cleanup, event webhook status/anon.

## Selesai baru-baru ini

- KB Bahan live + CRUD admin; pencarian tiket server-side; tes CreateTicket/aspirasi/forum/bidang
- Retry WA FAILED/EXPIRED; laporan label periode + CSV; nudge rating Tiket Saya
- Webhook admin UI + dispatcher SSRF-safe + tes endpoint; LoginThrottle Postgres
- Halaman publik `/lacak` & `/faq`; orphan use case dihapus (`CreateNotification`, `ListKategoriOptions*`)
- `UpdateWebhook` SSRF; dispatch `PERUBAHAN_STATUS` / `TIKET_SELESAI` / `ANON_MASUK`

## Masih terbuka

| Item | Catatan |
|------|---------|
| Dedup UI manajemen bidang/kategori/feedback-kategori | ~1.9k LOC clone |
| Agregasi analytics SQL | `analyticsOverview` masih reduce in-memory |
| Design-system bump | Butuh `GITHUB_TOKEN` read:packages |
| Event `SLA_TERLAMPAUI` | Schema/SLA belum ada — enum UI saja |
| Repo `listOptions` / `listFilterOptions` kategori | Method repo masih ada tanpa use case |

## Keamanan (sudah ditangani sebelumnya)

- `mustChangePassword` tidak client-writable; JWT revalidasi DB; seed-prod wajib password kuat
- Magic-byte MIME; security headers; Next ≥ 16.2.5
- Webhook create/update/dispatch/test lewat `assertSafeWebhookUrl`
