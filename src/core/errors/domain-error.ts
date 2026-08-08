import type { ErrorCode } from "@/shared-kernel/error-code";

// Domain/application error hierarchy. Physically defined in core so use cases
// can raise/return them while core depends on nothing outward. The application
// layer re-exports these as the public `AppError` surface and the HTTP adapter
// maps `.code` → status. Carry a stable `code`, never a raw string throw.

export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  readonly code = "VALIDATION" as const;
}

export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND" as const;
}

export class ConflictError extends DomainError {
  readonly code = "CONFLICT" as const;
}

export class AuthenticationError extends DomainError {
  readonly code = "AUTHENTICATION" as const;
}

export class AuthorizationError extends DomainError {
  readonly code = "AUTHORIZATION" as const;
}

/** Kegagalan sistem eksternal (mis. Menara). Sengaja opaque ke klien: 500. */
export class IntegrationError extends DomainError {
  readonly code = "INTERNAL" as const;
}
