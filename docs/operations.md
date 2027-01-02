# Operations

## Environment

The repository provides local development through Bun and a Compose deployment with PostgreSQL 17 and an app container. Hostnames, public URLs, environment ownership, and staging configuration are operator-maintained and are not established by the repository. See `.env.example` and `.env.docker.example` for the applicable variables.

## Environment variables

`DATABASE_URL` connects the application and migrator to PostgreSQL; `AUTH_SECRET` is required for authentication and should be generated with `openssl rand -base64 32`. `NEXTAUTH_URL` is the public authentication URL. `APP_PUBLIC_URL` is the callback origin and defaults to `NEXTAUTH_URL` in Compose. `NEW_REMINDER_BASE_URL`, `NEW_REMINDER_API_KEY`, and `NEW_REMINDER_WEBHOOK_SECRET` configure the optional new-reminder integration with the `suaraku` application profile (`appCode` `suaraku`, `appLabel` `SUARAKU`, scopes `read` and `write`). During the cutover the legacy `REMINDER_API_URL` and `REMINDER_API_KEY` are read when the new names are empty, and callbacks signed with the legacy `REMINDER_WEBHOOK_SECRET` are still accepted; clear the legacy names once the old key is revoked. `UPLOAD_DIR` stores uploads; `INITIAL_USER_PASSWORD` is required by the separate production seed. Store real credentials in the deployment secret store and do not commit them.

### Time zone

The server must run with `TZ=Asia/Makassar`. Monthly report boundaries, the year in ticket codes and the date of anonymous feedback use the server's local time. The Dockerfile, Compose file and `nixpacks.toml` set it; do not override it in the deployment environment.

### Accounts SSO

`ACCOUNTS_SSO_ENABLED="true"` adds the `accounts` OpenID Connect provider; any other value leaves only local passwords. It then needs `ACCOUNTS_URL` (origin without a trailing slash), `ACCOUNTS_CLIENT_ID` and `ACCOUNTS_CLIENT_SECRET`. Register `<origin>/api/auth/callback/accounts` as the return address and `<origin>/login` as the logout address in Accounts, which then also accepts `/login?logged_out=1`. A health check outside the image must request `/login?local=1`, because plain `/login` redirects to Accounts. Recreate the container after changing the switch (`docker compose up -d --no-deps app`); `docker compose restart` keeps the old values. SSO sessions that are already open stay valid until their own 12-hour limit.

#### Password login while SSO is on

The sign-in card links to `/login?local=1` ("Akses admin darurat"), which shows the local form without a silent check. `ACCOUNTS_ALLOW_PASSWORD_LOGIN` decides who may use a password:

| Value | Effect |
|---|---|
| `true` or unset (default, transition period) | Every active account with a valid password. |
| `emergency_only` | Only accounts without a Menara link (`menaraPegawaiId`). Linked accounts get the same answer as a wrong password. |

Any other value blocks every password login and logs the reason. The switch has no effect while SSO is off. Before setting `emergency_only`, confirm that at least one local `SUPERADMIN` without a Menara link can sign in. Password sessions opened before the change stay valid until they expire.

Every successful password login while SSO is on writes one JSON log line to the server console: `"msg":"emergency_local_login"` with `userId`. It is not stored in the database, so keep the container logs as long as the audit must be kept.

#### Rollback

Set `ACCOUNTS_SSO_ENABLED="false"` and run `docker compose up -d --no-deps app`; no database rollback is needed. This does **not** give a password to accounts that were created automatically (Menara sync) or that only ever used SSO: nobody knows their password. Prepare them before the rollback:

- One account: a `SUPERADMIN` sets a new password in **Pengguna** → edit → **Kata Sandi**.
- Many accounts: **Pengguna** → **Reset Password Massal** sends a temporary password by WhatsApp and forces a change at the next login. It resets **every** active reachable account except your own, including passwords people already know. Accounts without a WhatsApp route are skipped, and a failed delivery leaves the account reset, so check the delivery status in `WaNotification`: the number the screen reports is only what was queued.

## Build and image

`Dockerfile` builds dependency, builder, migrator and standalone runner stages from Bun 1.4.5. The runner executes as the `bun` user on port 3003 and includes a migration toolchain. Compose persists PostgreSQL and uploads in separate volumes.

## Deploy procedure

```mermaid
flowchart LR
  A[Configure environment and backups] --> B[Build image]
  B --> C[Start database and app]
  C --> D[Entrypoint deploys migrations]
  D --> E[Check application health]
```

For the repository's Compose configuration, prepare `.env` from `.env.docker.example` with real values and review the database target before running:

```bash
docker compose build
docker compose up -d app
docker compose ps
docker compose logs --tail=100 app
```

The app entrypoint applies pending migrations with up to ten attempts before starting the server. Production seeding is separate and deliberate. The operator must verify the target, set `INITIAL_USER_PASSWORD`, and provide the private roster before running the seed:

```sh
APP_CONTAINER=<container-name-or-id>
docker exec -u root "$APP_CONTAINER" mkdir -p /migrate/prisma/data/private
docker cp prisma/data/private/pegawai.ts "$APP_CONTAINER":/migrate/prisma/data/private/pegawai.ts
docker exec -w /migrate -e INITIAL_USER_PASSWORD="$INITIAL_USER_PASSWORD" "$APP_CONTAINER" bun run db:seed:prod
```

Inspect the seed and confirm the actual host procedure with its operator before running. Never put roster data or credentials in Git.

## Health check and monitoring

The image checks `/login?local=1` through HTTP every 30 seconds. Compose also checks PostgreSQL with `pg_isready`. Review container status and logs for migration failures and application errors; external alerting is operator-maintained.

## Scheduled Menara sync

Set `MENARA_BASE_URL` to the HTTPS directory URL and configure `MENARA_API_KEY` with `pegawai:read`. Store the same `CRON_SECRET` in the app and the scheduler secret store. The scheduler sends `POST /api/v1/cron/integrations/menara` with `x-cron-secret` and an empty body, every 10 minutes.

Add a second, daily schedule for `POST /api/v1/cron/integrations/menara?mode=snapshot`. It compares every pegawai again, so a conflict that was fixed in Suaraku disappears without waiting for a new change in Menara. Unresolved conflicts stay visible in **Pengguna → Sinkronisasi Menara** until then.

When Menara marks a pegawai `PENSIUN`, `PINDAH` or `NON_AKTIF`, the sync turns the account off. It turns the account on again when the pegawai returns, but only if the sync was what turned it off. An account turned off by an admin stays off. A SUPERADMIN is never turned off by the sync.

Before enabling the schedule, check the cursor using `GET /api/v1/integrations/menara/sync` with a SUPERADMIN session. If no cursor exists, review **Pratinjau** and run **Snapshot Penuh** from **Pengguna → Sinkronisasi Menara**. After enabling the schedule, confirm HTTP `200` and use the status endpoint to verify the cursor and last success timestamp. The cursor can stay the same when Menara has no new changes.

HTTP `409` means another sync owns the run. On `500`, check the app log for the safe error code and use the stored cursor to resume after recovery. Disable the schedule to pause automated runs. The SUPERADMIN panel remains available for manual recovery.

## Scheduled ticket SLA reminders

Use the same `CRON_SECRET`. The scheduler sends `POST /api/v1/cron/tickets/sla` with `x-cron-secret` and an empty body; every 15–60 minutes is enough. Each run looks at open `BARU`/`DIPROSES` tickets that have a deadline and acts at most once per stage. When 20% of the SLA window remains it sends an in-app notice and a push. When the deadline passes it sends an in-app notice and a push, a WhatsApp message to the assignee and the bidang admins, and the `SLA_TERLAMPAUI` outbound webhook. While a ticket stays overdue, it adds an in-app reminder every 24 hours, at most three times. Notices go to the assignee, or to every active user of the owning bidang when the ticket is unassigned. The response reports counts only. Repeated or overlapping runs do not send duplicates.

## Notifications: outbox, push and WhatsApp

Every ticket event goes through one pipeline. The in-app `Notification` is written at once. Push and WhatsApp deliveries are queued in `KirimanNotifikasi` (one row per recipient and channel, with a unique `kunci`) and sent after the HTTP response. `POST /api/v1/cron/notifikasi` with `x-cron-secret` and an empty body is the safety net and must run every minute. It also sends WhatsApp follow-ups for replies that are still unread after 60 minutes, reminds the reporter on day 3 after `SELESAI`, and closes still-unconfirmed tickets on day 7 without a rating. Overlapping runs do not send duplicates. Rules live in `src/core/services/notifications/aturan-notifikasi.ts`.

| Event | Recipients | Channels |
|---|---|---|
| New ticket | Bidang staff | In-app and push; WhatsApp to bidang admins only |
| Assigned | Reporter / new assignee | In-app and push / plus WhatsApp |
| `DIPROSES`, `TERTUNDA` | Reporter | In-app and push |
| `SELESAI` | Reporter | In-app, push and WhatsApp |
| Reply | The other party (assignee, or bidang admins when unassigned) | In-app and push; WhatsApp after 60 minutes if unread |
| Closed with rating | Assignee; bidang admins when rating is 1–2 | In-app; push for low ratings |
| Day 3 / day 7 after `SELESAI` | Reporter (and assignee on close) | Reminder: in-app, push, WhatsApp / close: in-app |

WhatsApp and push texts carry the ticket code, category and link, never the ticket title. Users may turn WhatsApp off on `/m/notifikasi`; new assignments, SLA notices and account messages are still sent. Password-reset messages are sent with new-reminder's `sensitive` flag and their text is not stored in `WaNotification`.

Push uses Firebase Cloud Messaging and is optional. To enable it:

1. Create a Firebase project and add a Web app.
2. Under **Project settings → Cloud Messaging → Web Push certificates**, generate a key pair; its public key is `FIREBASE_VAPID_KEY`.
3. From the Web app config, set `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_APP_ID`, `FIREBASE_MESSAGING_SENDER_ID` and `FIREBASE_PROJECT_ID`.
4. Under **Service accounts**, generate a private key and store `client_email` as `FIREBASE_CLIENT_EMAIL` and `private_key` as `FIREBASE_PRIVATE_KEY` in the secret store.
5. Schedule `POST /api/v1/cron/notifikasi` every minute and deploy the migration.

All Firebase values are read at runtime, so no rebuild is needed. Users enable push per device on `/m/notifikasi`. On iPhone and iPad, web push only works after the user adds `/m` to the Home Screen and opens it from there. Without these variables push deliveries are skipped and in-app and WhatsApp keep working.

SLA targets are set per category by a SUPERADMIN under **Kategori**. Categories have no target until one is set, and existing tickets keep the deadline they were created with.

## Backup and restore

Back up both the PostgreSQL database and the uploads volume before a deployment that changes data. Store backups outside the host with access controls, and regularly test restoration into an isolated environment. Backup location, schedule and retention are operator-maintained; they cannot be inferred from this repository.

The production backup follows these rules:

- A separate machine pulls the copies over SSH. The application host has no access to them, so it cannot delete them.
- It runs weekly, and a missed run starts when that machine is on again. The last 26 copies are kept. A new copy replaces nothing until it is complete and readable.
- Copies hold personal data. Only the operator's account may read them.
- A failed run sends the operator a WhatsApp message through new-reminder. That service can be down together with the application, so sending is retried until it is accepted.
- Environment secrets such as `AUTH_SECRET` are not part of the backup. Keep them in the password manager.

Take a copy of both. `pg_restore -f /dev/null` reads the whole dump, so it also finds one that was cut off:

```sh
docker exec <db-container> sh -c 'pg_dump -U "$POSTGRES_USER" -Fc suaraku' > suaraku.dump
pg_restore -f /dev/null suaraku.dump
docker exec <app-container> tar -C <UPLOAD_DIR> -czf - . > uploads.tar.gz
```

Restore the database into a new, empty database first, and check it before pointing the application at it:

```sh
createdb -h <host> -U <user> suaraku_restore
pg_restore -h <host> -U <user> -d suaraku_restore --no-owner --no-acl suaraku.dump
```

Restore attachments through the app container, so the files belong to its user. Files with the same name are overwritten; list the archive first with `tar -tzf uploads.tar.gz`.

```sh
docker exec -i <app-container> tar -C <UPLOAD_DIR> -xzf - < uploads.tar.gz
```

Then open an attachment from its ticket. Repeat the restore test after a PostgreSQL major upgrade or a change to the backup.

## Rollback

Keep the previous image and verified database/upload backups. Review migration compatibility before rolling back application code; switching images alone does not reverse database migrations. The environment-specific rollback and recovery commands are operator-maintained.

## Incident playbook

- App fails to start: inspect app and database logs, connection settings and migration errors. Avoid manually editing production schema while diagnosing.
- Login fails: verify `AUTH_SECRET`, `NEXTAUTH_URL`, and database availability without exposing secret values.
- Notification callbacks fail: verify reachability and matching webhook secrets, then inspect logs without printing payloads or keys.
- Uploads unavailable: check the configured upload path and persistent volume before attempting recovery.
