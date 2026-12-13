# Development

## Prerequisites

Install Bun 1.4.5 or newer and PostgreSQL. Check `bun --version` and `psql --version`; `package.json` and `bun.lock` are the version sources.

## Local setup

```bash
bun install --frozen-lockfile
cp .env.example .env
# Set DATABASE_URL for a disposable local development database and AUTH_SECRET.
bun run db:generate
bun run db:push
bun run db:seed
bun run dev
```

The seed clears existing tables and creates demo data. Use it only on a local development database; see [testing](testing.md#development-seed). The web server listens on port 3003. Generate the authentication secret with `openssl rand -base64 32` and keep it out of version control.

## Environment

`.env.example` lists database, authentication, upload storage, notification and Menara integration settings. Use local credentials and secrets; the example values are not production credentials.

## Scripts

The authoritative commands are in [package.json](../package.json):

| Script | Command |
|---|---|
| `preinstall` | `bunx only-allow bun` |
| `dev` | `bun --bun next dev -p 3003` |
| `build` | `NODE_ENV=production bun --bun next build --webpack` |
| `start` | `bun --bun next start -p 3003` |
| `lint` | `eslint` |
| `typecheck` | `tsc --noEmit` |
| `db:generate` | `prisma generate` |
| `db:push` | `prisma db push` |
| `db:migrate` | `prisma migrate dev` |
| `db:seed` | `bun prisma/seed.ts` |
| `db:seed:prod` | `bun prisma/seed-prod.ts` |
| `db:studio` | `prisma studio` |
| `test` | `bun scripts/test.ts all` |
| `test:unit` | `bun scripts/test.ts unit` |
| `test:integration` | `bun scripts/test.ts integration` |
| `test:coverage` | `bun scripts/coverage-gate.ts` |
| `test:watch` | `bun test --watch --isolate --path-ignore-patterns '**/*.integration.test.ts' tests/` |
| `test:e2e` | `scripts/browser-slot.sh playwright test` |
| `check` | `bun run lint && bun run typecheck && bun run test:unit` |

## Branching and commits

Follow the workspace workflow when present. Do not commit or push without a task-specific instruction.

## Adding a feature

Start with the domain entities and use cases in `src/core`, define repository interfaces, implement adapters under `src/infrastructure`, and wire them through `src/application/composition`. Add boundary validation and authorization before connecting routes or presentation code. Update documentation and relevant tests.

## Code conventions

Keep the domain independent of Next.js and Prisma. The enforced import boundaries and exceptions are described in [architecture](architecture.md). Do not edit vendored BPS design-system components locally.

## Testing

`bun run check` runs lint, type checking and unit tests without a database. Integration tests require a disposable local test database; coverage thresholds, accounts and browser lanes are described in [testing](testing.md).

## Contributing

Explain the problem, behavior and checks in the review. Preserve other work in the checkout and report checks that could not be run.
