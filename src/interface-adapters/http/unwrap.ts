import type { DomainError } from "@/core/errors";
import type { Result } from "@/shared-kernel/result";

// Bridges the use-case Result channel into the throw-based HTTP wrapper:
// success → value, failure → throw the AppError for `withErrorMapping` to map.
export function unwrap<T>(result: Result<T, DomainError>): T {
  if (!result.ok) throw result.error;
  return result.value;
}
