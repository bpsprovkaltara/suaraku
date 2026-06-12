import type { Role } from "@/core/entities/enums";

// The acting subject passed into use cases. A plain value object — no session
// or framework coupling — so use cases stay testable in isolation.
export type Actor = {
  id: string;
  role: Role;
  bidangId: string | null;
  name?: string | null;
};
