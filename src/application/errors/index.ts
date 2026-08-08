// Public error surface for the outer layers (policies, guards, route handlers).
// The hierarchy itself is defined in core/errors (so core stays dependency-free);
// here we re-export it under the conventional `AppError` name plus the concrete
// subclasses. `mapErrorToHttp` consumes `.code` to choose an HTTP status.

import { DomainError } from "@/core/errors";

export {
  DomainError as AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  AuthenticationError,
  AuthorizationError,
  IntegrationError,
} from "@/core/errors";

export function isAppError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}
