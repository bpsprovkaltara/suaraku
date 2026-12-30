# API

## Summary

The web application exposes versioned routes under `/api/v1` on its configured origin. Standard success helpers in `src/interface-adapters/http/api-response.ts` return `{ "data": ... }` for 200/201 and an empty body for 204. Error mapping lives in `src/interface-adapters/http/`; routes may also return files or custom responses. Treat each route and its tests as the authoritative contract.

## Authentication

NextAuth handles session authentication under `/api/auth/[...nextauth]`. Individual v1 handlers enforce their own session, role, and object-level rules; public paths in `src/proxy.ts` do not by themselves grant authorization. Inspect the handler and use case before calling an endpoint. The incoming notification webhook uses an HMAC signature instead of a session.

When Accounts SSO is enabled, `/api/auth/callback/accounts` accepts an ID token and finds the active user whose `menaraPegawaiId` equals its `menara_id` claim. It never matches on `email`, `name` or `sub` and never creates a user. Other people return to `/login?sso_error=no_access`. An SSO session ends 12 hours after login, even while in use, and skips the forced local password change. The raw ID token stays in the encrypted session cookie and is never part of the session object.

A visitor without a session who opens `/login` or a protected page is sent once to `/auth/sso/start?mode=silent`, which asks Accounts with `prompt=none`. The check does not run again for 60 seconds (`sso_probe` cookie), and never when the address has `logged_out`, `local`, `sso_error` or `error`. `mode=tab` with a valid `rid` starts a login in a new tab that ends at `/auth/sso/complete`; that page reports the result to the open `/login` tabs over `BroadcastChannel` and closes itself. Any other `mode` starts a normal login. `next` must be a path inside the app. The callback wrapper returns "not logged in" answers to a clean `/login`, other failures to `/login?sso_error=sso_denied`, and repeats the login once when the Auth.js `state`/PKCE cookies expired. When Accounts does not answer, the visitor returns with `sso_error=sso_unavailable`. `GET /auth/sso/logout` ends the Suaraku session and, for an SSO session, continues to the Accounts `end-session` address and back to `/login?logged_out=1`. Other apps that are open stay open until their own session limit.

## Health and observability

The Docker health check requests `/login?local=1` on the application port. This is a web availability check, not a database readiness contract. No separate health endpoint is documented here.

## Bidang

`GET /api/v1/bidang` requires a session and accepts an optional `search` query parameter. `POST /api/v1/bidang` requires a session and the `SUPERADMIN` role. The body is validated by `createBidangSchema`: `slug` is 2–40 lowercase letters, digits or hyphens; `label` and `namaLengkap` are nonempty with maximum lengths 80 and 160; `color` is an HSL triplet such as `214 89% 45%`.

Example request body:

```json
{"slug":"contoh","label":"Contoh","namaLengkap":"Bidang Contoh","color":"214 89% 45%"}
```

The POST handler returns status 201 and a `data` object containing the created entity, including its generated `id`, fields, and timestamps. See `src/app/api/v1/bidang/route.ts` and `src/shared/validations/bidang.validation.ts` for the live contract.

## Route inventory

The following methods are exported by the current v1 route files. Per-method access and validation differ; consult the named source file and tests rather than assuming a common role.

| Path | Methods |
|---|---|
| `/api/v1/aspirasi/[kode]/attachments/[id]` | `GET` |
| `/api/v1/aspirasi/[kode]/attachments` | `POST` |
| `/api/v1/aspirasi/[kode]/comments` | `GET`, `POST` |
| `/api/v1/aspirasi/[kode]` | `GET`, `PUT`, `DELETE` |
| `/api/v1/aspirasi/[kode]/vote` | `POST` |
| `/api/v1/aspirasi` | `GET`, `POST` |
| `/api/v1/bidang/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/bidang` | `GET`, `POST` |
| `/api/v1/cron/integrations/menara` | `POST` |
| `/api/v1/cron/notifikasi` | `POST` |
| `/api/v1/cron/tickets/sla` | `POST` |
| `/api/v1/forum/comments/[id]/solution` | `POST` |
| `/api/v1/forum/comments/[id]/vote` | `POST` |
| `/api/v1/integrations/menara/sync` | `GET`, `POST` |
| `/api/v1/kategori/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/kategori` | `GET`, `POST` |
| `/api/v1/kb/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/kb` | `GET`, `POST` |
| `/api/v1/kritik-saran/kategori/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/kritik-saran/kategori` | `GET`, `POST` |
| `/api/v1/kritik-saran/report/download` | `GET` |
| `/api/v1/kritik-saran/report` | `GET` |
| `/api/v1/kritik-saran` | `GET`, `POST` |
| `/api/v1/notifications/[id]/read` | `POST` |
| `/api/v1/notifications/read-all` | `POST` |
| `/api/v1/notifications` | `GET` |
| `/api/v1/perangkat-push/konfigurasi` | `GET` |
| `/api/v1/perangkat-push` | `POST`, `DELETE` |
| `/api/v1/search` | `GET` |
| `/api/v1/tickets/[kode]/assign` | `POST` |
| `/api/v1/tickets/[kode]/assignees` | `GET` |
| `/api/v1/tickets/[kode]/attachments/[id]` | `GET` |
| `/api/v1/tickets/[kode]/attachments` | `POST` |
| `/api/v1/tickets/[kode]/close` | `POST` |
| `/api/v1/tickets/[kode]/replies` | `POST` |
| `/api/v1/tickets/[kode]` | `GET`, `PATCH`, `PUT`, `DELETE` |
| `/api/v1/tickets/analytics` | `GET` |
| `/api/v1/tickets/laporan` | `GET` |
| `/api/v1/tickets` | `GET`, `POST` |
| `/api/v1/tickets/stats` | `GET` |
| `/api/v1/users/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/users/me/notifikasi` | `GET`, `PATCH` |
| `/api/v1/users/me/password` | `POST` |
| `/api/v1/users/reset-passwords` | `POST` |
| `/api/v1/users` | `GET`, `POST` |
| `/api/v1/voting/[id]/kategori/[kategoriId]/suara` | `PUT` |
| `/api/v1/voting/[id]/kategori-edit` | `GET` |
| `/api/v1/voting/[id]/partisipasi` | `GET` |
| `/api/v1/voting/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/voting/[id]/tutup-paksa` | `POST` |
| `/api/v1/voting` | `GET`, `POST` |
| `/api/v1/wa-notifications/[id]/retry` | `POST` |
| `/api/v1/wa-notifications` | `GET` |
| `/api/v1/webhooks/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/v1/webhooks/[id]/test` | `POST` |
| `/api/v1/webhooks` | `GET`, `POST` |

## Webhook

`POST /api/webhooks/new-reminder` reads the raw body and checks the `x-signature` header against `NEW_REMINDER_WEBHOOK_SECRET` or, during the cutover, the legacy `REMINDER_WEBHOOK_SECRET` before parsing JSON. Invalid signatures return 401; invalid JSON or schema return 400. A valid payload requires a nonempty `id` and a status of `QUEUED`, `SENT`, `FAILED`, or `EXPIRED`; `phone`, `event`, `sentAt`, `error`, and `timestamp` are optional. On success the endpoint returns `{ "ok": true }`; persistence failure returns 500 for retry. See `src/app/api/webhooks/new-reminder/route.ts` and `src/shared/validations/notification.validation.ts`.

## References

- [Database](database.md)
- [Development](development.md)
- `src/app/api/` and `src/interface-adapters/http/`
