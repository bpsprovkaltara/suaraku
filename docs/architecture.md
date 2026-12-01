# Architecture

## Principles

Keep domain logic independent of delivery and storage. `eslint.config.mjs` enforces dependency boundaries; when this document conflicts with the configuration, inspect and correct the documentation against the working tree.

## Tech stack

The application uses Next.js, React, TypeScript, Prisma, PostgreSQL and Bun. `package.json` and `bun.lock` are authoritative for dependencies and their resolved versions.

## System context

```mermaid
flowchart LR
  User[Users] --> Web[Next.js application]
  Web --> DB[(PostgreSQL)]
  Web --> Menara[Menara directory]
  Web --> Reminder[New Reminder notifications]
```

## Structure and layers

`src/core/` contains entities, use cases, pure services and repository/port interfaces. `src/application/` composes use cases and concrete infrastructure. `src/infrastructure/` implements database, auth, storage, notification and external-service adapters. `src/interface-adapters/http/` maps HTTP responses and errors. `src/presentation/` contains shared UI, hooks, providers and styles. `src/shared/` contains shared configuration and validation; `src/shared-kernel/` contains dependency-free result and error primitives. `src/app/` contains App Router pages, layouts, routes and local components.

The dependency direction is app/presentation → application/composition → core, with infrastructure implementing core interfaces. Core imports only shared-kernel and allowed shared utilities. Prisma rows stay inside infrastructure. Type-only imports may cross selected boundaries; see the lint configuration.

## Request flow

Many existing pages still fetch via React Query and `/api/v1`; new server-rendered page data should call composed use cases directly rather than fetch the app’s own route. Client mutations use thin Server Actions or route handlers. Route handlers also serve external consumers and webhooks. React Query remains appropriate for polling, optimistic updates and autocomplete.

## Security model

Session and role gates protect server and HTTP entry points; use cases enforce ownership. Inputs are validated at boundaries. Anonymous feedback avoids user, device and IP linkage. Uploads and webhook integrations have separate validation and trust boundaries; see `../AGENTS.md` and `api.md`.

## External integrations

Menara provides employee directory synchronization. New Reminder delivers notifications and sends signed callbacks. The application must handle unavailable services and reject invalid webhook signatures; inspect the relevant adapters and use cases for the active contract.

## Lint contract

`eslint.config.mjs` blocks prohibited layer imports, database access from actions, client query libraries in page/layout entry points and oversized source files, with explicit exceptions for generated code and design-system UI. `eslint.legacy-allowlist.mjs` caps existing exceptions; cleanup must reduce the corresponding maximum. App Router paths containing glob metacharacters are escaped before matching. Run `bun run lint`, `bun run typecheck`, and relevant tests after changing boundaries.

## Design decisions

Pure calculations and policies belong in core services and can be shared with clients; orchestration needing repositories belongs in use cases, assembled through application composition. The boundary prevents domain logic from depending on database or framework implementations.
