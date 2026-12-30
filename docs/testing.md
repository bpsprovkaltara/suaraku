# Testing

Workspace rules are in `TESTING.md` (§2–§5); this document records Suaraku-specific setup.

## Lanes and commands

Suaraku uses server-bun, E2E and Docker lanes. Server tests run under Bun; Playwright uses Node 24 (`.node-version`). The E2E CI job did not install `setup-node` in the documented revision.

| Tier | Command | Scope |
|---|---|---|
| Fast, no services | `bun run check` | Lint, typecheck and unit tests |
| Unit | `bun run test:unit` | Lane `unit` of `scripts/test.ts`: `bun test --isolate` over `tests/`, excluding integration files; no DB/Redis/network |
| Integration | `bun run test:integration` | Lane `integration`: `*.integration.test.ts` and `*.integration.test.tsx` against worktree test DB |
| Both | `bun run test` | Unit and integration |
| Watch | `bun run test:watch` | Rerun unit tests after changes |
| CI coverage | `bun run test:coverage` | Unit and integration with line, function, branch and statement thresholds |
| E2E | `bun run test:e2e` | Role matrix and axe smoke |

Tests using `testDatabaseUrl()` belong in files with the `.integration.test.ts` or `.integration.test.tsx` suffix. The helper fails in the unit lane. The integration lane fails without `TEST_DATABASE_URL`. `bun run check` requires no DB.

## Runner

The scripts in `package.json` run the two Bun lanes. `scripts/test.ts` discovers each lane's files under `tests/`, prepares the worktree test database for integration and passes its URL to that lane. Set `SUARAKU_TEST_TIMEOUT_MS` to override the 10-minute timeout for a lane. Watch sessions run until stopped.

To select a file, pass its path or part of its name after `--`. Use `--option=value` for Bun options that accept a value.

```sh
bun run test:unit -- tests/kategori-api.test.ts
bun run test:integration -- --watch
```

Import test APIs from `bun:test`. Register module mocks before dynamically importing code that depends on them. `--isolate` gives each test file its own module registry. For tests that change environment variables, use `stubEnv` and restore them with `unstubAllEnvs` from `tests/helpers/bun-compat.ts`. Import a module with a unique query string when a test needs it to read the changed environment at import time.

## Coverage

`scripts/coverage-gate.ts` runs both Bun lanes with an Istanbul preload. The gate merges the counters from both lanes, maps them to the original TypeScript sources and writes `coverage/coverage-summary.json`. It assigns zero hits to untested source files without importing them. The scope in `scripts/coverage-scope.ts` covers `src/` with exclusions for generated code, declaration files and vendored design-system copies.

The global thresholds in `scripts/coverage-thresholds.json` are 26% for lines, 17% for functions, 22% for branches and 26% for statements. Thresholds may only increase. [Issue #14](https://github.com/bpsprovkaltara/suaraku/issues/14) tracks the 80% goal.

Measured on 2026-12-17 with Bun 1.4.5 and a disposable PostgreSQL 18 database. Lines reached 26.58%, functions 18.19%, branches 22.62% and statements 26.07%.

## Test lint rules

`eslint.config.mjs` configures `@vitest/eslint-plugin` to lint `bun:test` imports in `tests/`, as well as Playwright lint in `e2e/` and ESLint disable descriptions. Assert `Result` and `safeParse` with `assertOk`, `assertErr` and `assertSuccess` from `tests/helpers/assert-result.ts`. These fail on the wrong branch and narrow types. E2E helpers `expectHome` and `checkAccessibility` count as assertions.

## Test database

The integration lane uses `tests/helpers/test-db.ts` to prepare `suaraku_<slug>_tmpl_test` and `suaraku_<slug>_test`. The slug derives from the worktree and may be overridden with `TEST_DB_SLUG`; names must match `^[a-z0-9_]+_test$`. A migration hash controls template rebuild via `prisma migrate deploy`; the run database is recreated from the template each run. `TEST_DATABASE_URL` names only a local server, without database name or `?host=`; application `DATABASE_URL` is never a fallback.

```sh
cp .env.test.example .env.test   # set USER
bun run test
```

Only `TEST_*` variables are loaded from `.env.test`. Worktrees without that file use the main checkout's test environment. CI uses PostgreSQL 16 and `suaraku_main_test`.

## Test accounts

`prisma/test-accounts.ts` is authoritative. Login uses usernames and the non-secret fixture password `Test1234!`.

| Username | Role | Active | Purpose |
|---|---|---|---|
| `superadmin` | SUPERADMIN | Yes | Superadmin |
| `admin` | ADMIN (IPDS) | Yes | Admin |
| `pimpinan` | PIMPINAN | Yes | Management |
| `pegawai` | PEGAWAI | Yes | Social statistics unit |
| `pegawai2` | PEGAWAI | Yes | Same-role isolation, regional accounts unit |
| `nonaktif` | PEGAWAI | No | Login rejection |
| `tanpaunit` | PEGAWAI | Yes | No work unit |

## E2E

```sh
bunx playwright install chromium
bun run test:e2e
E2E_SKIP_BUILD=1 bun run test:e2e
E2E_BASE_URL=http://127.0.0.1:3003 bun run test:e2e
```

By default Playwright starts Next on a free port, recreates and seeds a separate `suaraku_<slug>_e2e_test` DB, builds unless skipped, and generates an `AUTH_SECRET` per run. `E2E_BASE_URL` uses an external server without local webServer/database setup. Auth setup saves ignored storage state. The role matrix checks each home and a denied page: superadmin `/kotak-masuk`; admin `/kotak-masuk` versus `/pengguna`; pimpinan `/analitik` versus `/pengguna`; employees `/tiket-saya` versus `/analitik`. The inactive account must fail login. `accounts-sso.spec.ts` runs against a second Next server (`e2e/sso-server.ts`, SSO on, same build and database) and a fake Accounts; the Google page is replaced in the browser. Set `E2E_ACCOUNTS_URL`, `E2E_ACCOUNTS_SECRET` and a fixed `E2E_SSO_PORT` to use a real local Accounts that knows the client `suaraku` with return address `http://localhost:<port>/api/auth/callback/accounts`. `mobile-lapor.spec.ts` reports a problem from `/m` with `e2e/fixtures/foto-gps.jpg` (2400×1600 with GPS EXIF) and checks that the stored photo is 1920×1280 with no EXIF, then opens it from the IPDS admin's notifications. `mobile-screenshots.spec.ts` saves phone screenshots from test accounts to `test-results/ui-screenshots/`, uploaded by CI as `ui-screenshots`.

Each home is scanned by axe with WCAG 2.0/2.1/2.2 A/AA; serious or critical violations fail, with exclusions documented in `e2e/accessibility.ts`. CI forbids focused tests, retries once for trace collection and still fails flaky tests; local retries are zero. Headless Chromium saves trace, screenshots and video on failure. CI uploads results and reports on failure. `e2e/motion-recording.spec.ts` walks the superadmin shell (sidebar navigation, sidebar collapse, confirm dialog, drawer, tabs, select, user menu, phone menu) with video always on; CI uploads those videos as the `motion-recording` artifact (7 days) for motion review.

## Lane profile

Unit and integration cover use cases, repositories, routes and actions; browser tests cover role and selected journeys. The local browser script acquires a machine slot through `scripts/browser-slot.sh` and `with-browser-slot` on PATH. Wait if the slot is busy; do not bypass it. `PW_WORKERS` defaults to two locally; CI uses one worker. Runs are limited to 45 minutes. Workers run browser-free checks; the gate runs E2E once after integration. No verify skill exists in this revision.

## Development seed

`bun run db:seed` is destructive: it empties tables and creates demo data and test accounts. It rejects production, non-local hosts including `?host=` overrides, and database names outside `suaraku`, `*_dev` or `*_test`. Production uses the separate `db:seed:prod`. Guards and fixtures are tested in `tests/test-db.test.ts` and `tests/test-accounts.test.ts`; a repository integration example is in `tests/integration/user-repository.integration.test.ts`.
