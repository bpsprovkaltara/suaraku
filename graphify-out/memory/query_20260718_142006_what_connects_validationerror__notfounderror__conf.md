---
type: "query"
date: "2026-07-18T14:20:06.672856+00:00"
question: "What connects ValidationError, NotFoundError, ConflictError to the rest of the system?"
contributor: "graphify"
source_nodes: ["ValidationError", "NotFoundError", "ConflictError", "DomainError"]
---

# Q: What connects ValidationError, NotFoundError, ConflictError to the rest of the system?

## Answer

Graph BFS only finds them inside domain-error.ts (siblings of Auth errors via DomainError). Real wiring is type-only + throw/err patterns AST misses: entities throw ValidationError on invariants; use cases return err(NotFound/Conflict/Validation); HTTP guard throws Validation; PrismaTicketRepo throws Conflict; application re-exports as AppError; map-error-to-http maps .code to 400/404/409. Weak graph edges = AST does not model throw/Result usage as edges.

## Source Nodes

- ValidationError
- NotFoundError
- ConflictError
- DomainError