import type { Role } from "@/core/entities/enums";

// The acting subject passed into use cases. A plain value object — no session
// or framework coupling — so use cases stay testable in isolation.
export type Actor = {
  id: string;
  /** Active role (the currently-selected profile). Authorization predicates use this. */
  role: Role;
  /** Full set of roles the user holds. Optional — present when injected from session. */
  roles?: Role[];
  bidangId: string | null;
  name?: string | null;
};
