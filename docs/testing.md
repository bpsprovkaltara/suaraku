# Testing

Workspace rules are in `TESTING.md` (§2–§5); this document records Suaraku-specific setup.

## Lanes and commands

Suaraku uses server-bun, E2E and Docker lanes. Server tests run under Bun; Playwright uses Node 24 (`.node-version`). The E2E CI job did not install `setup-node` in the documented revision.

| Tier | Command | Scope |
|---|---|---|
| Fast, no services | `bun run check` | Lint, typecheck and unit tests |
| Unit | `bun run test:unit` | Vitest `unit`, excluding integration files; no DB/Redis/network |
| Integration | `bun run test:integration` | `*.integration.test.ts` against worktree test DB |
| Both | `bun run test` | Unit and integration |
| CI coverage | `bun run test:coverage` | Unit and integration with thresholds |
| E2E | `bun run test:e2e` | Role matrix and axe smoke |

Tests using `testDatabaseUrl()` must be named `*.integration.test.ts`; the helper fails inside the unit project. Integration global setup fails without `TEST_DATABASE_URL`; `bun run check` requires no DB. Run Vitest through the scripts or `bun --bun vitest`, because the password adapter uses `Bun.password`, unavailable under Node.

## Coverage

Istanbul is used because Bun lacks the V8 provider's `node:inspector`. `vitest.config.ts` includes `src/`, excluding generated Prisma client and declaration files. Historical measurements from 2026-11-03 were lines 26.66% (threshold 26), functions 17.90% (17), branches 22.55% (22), and statements 26.15% (26), measured identically three times against a worktree DB. Thresholds are floored baselines and may only increase; [issue #14](https://github.com/bpsprovkaltara/suaraku/issues/14) tracks the 80% goal. Do not treat historic values as a current run.

## Test lint rules

`eslint.config.mjs` enables Vitest lint in `tests/`, Playwright lint in `e2e/` and eslint-comment descriptions. Assert `Result` and `safeParse` with `assertOk`, `assertErr` and `assertSuccess` from `tests/helpers/assert-result.ts`; these fail on the wrong branch and narrow types. E2E helpers `expectHome` and `checkAccessibility` count as assertions.

## Test database

Integration global setup uses `tests/helpers/test-db.ts` to prepare `suaraku_<slug>_tmpl_test` and `suaraku_<slug>_test`. The slug derives from the worktree and may be overridden with `TEST_DB_SLUG`; names must match `^[a-z0-9_]+_test$`. A migration hash controls template rebuild via `prisma migrate deploy`; the run database is recreated from the template each run. `TEST_DATABASE_URL` names only a local server, without database name or `?host=`; application `DATABASE_URL` is never a fallback.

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

By default Playwright starts Next on a free port, recreates and seeds a separate `suaraku_<slug>_e2e_test` DB, builds unless skipped, and generates an `AUTH_SECRET` per run. `E2E_BASE_URL` uses an external server without local webServer/database setup. Auth setup saves ignored storage state. The role matrix checks each home and a denied page: superadmin `/kotak-masuk`; admin `/kotak-masuk` versus `/pengguna`; pimpinan `/analitik` versus `/pengguna`; employees `/tiket-saya` versus `/analitik`. The inactive account must fail login.

Each home is scanned by axe with WCAG 2.0/2.1/2.2 A/AA; serious or critical violations fail, with exclusions documented in `e2e/accessibility.ts`. CI forbids focused tests, retries once for trace collection and still fails flaky tests; local retries are zero. Headless Chromium saves trace, screenshots and video on failure. CI uploads results and reports on failure.

## Lane profile

Unit and integration cover use cases, repositories, routes and actions; browser tests cover role and selected journeys. The local browser script acquires a machine slot through `scripts/browser-slot.sh` and `with-browser-slot` on PATH. Wait if the slot is busy; do not bypass it. `PW_WORKERS` defaults to two locally; CI uses one worker. Runs are limited to 45 minutes. Workers run browser-free checks; the gate runs E2E once after integration. No verify skill exists in this revision.

## Development seed

`bun run db:seed` is destructive: it empties tables and creates demo data and test accounts. It rejects production, non-local hosts including `?host=` overrides, and database names outside `suaraku`, `*_dev` or `*_test`. Production uses the separate `db:seed:prod`. Guards and fixtures are tested in `tests/test-db.test.ts` and `tests/test-accounts.test.ts`; a repository integration example is in `tests/integration/user-repository.integration.test.ts`.
