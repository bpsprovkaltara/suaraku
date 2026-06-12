// The error taxonomy, shared by core domain errors and the HTTP mapper.
// Lives in the shared kernel so both inner (core) and outer (adapters) agree
// on the same discriminator without depending on each other.

export type ErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CONFLICT"
  | "AUTHENTICATION"
  | "AUTHORIZATION"
  | "INTERNAL";
