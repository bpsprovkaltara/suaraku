// Shared edit/delete window rule. An author may edit or delete their own
// ticket/aspirasi only within 24 hours of creation; afterwards it is permanent.
// Pure function so use cases stay testable and the rule has one home.

export const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

export function isWithinEditWindow(createdAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - createdAt.getTime() < EDIT_WINDOW_MS;
}
