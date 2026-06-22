// In-memory brute-force throttle for credential login. Keyed by normalised
// username (the client IP is not reliably available inside the NextAuth
// `authorize` callback).
//
// CAVEAT: state is per-process and resets on redeploy. This is sufficient for a
// single-instance internal deployment. For multi-instance / serverless, move
// this to a shared store (Redis / Postgres) — tracked in docs/BACKLOG.md.

const MAX_FAILURES = 5; // failures allowed inside the window before lock-out
const WINDOW_MS = 15 * 60 * 1000; // rolling window for counting failures
const LOCK_MS = 15 * 60 * 1000; // lock duration once the threshold is hit

type Entry = { count: number; firstAt: number; lockedUntil: number };

const attempts = new Map<string, Entry>();

function keyOf(username: string): string {
  return username.trim().toLowerCase();
}

// Drop stale entries so the map can't grow unbounded. Called on every check.
function prune(now: number): void {
  for (const [k, e] of attempts) {
    const expired = e.lockedUntil < now && now - e.firstAt > WINDOW_MS;
    if (expired) attempts.delete(k);
  }
}

export function isLocked(username: string): boolean {
  const now = Date.now();
  prune(now);
  const e = attempts.get(keyOf(username));
  return !!e && e.lockedUntil > now;
}

export function recordFailure(username: string): void {
  const now = Date.now();
  const key = keyOf(username);
  const e = attempts.get(key);

  // No entry, or the window has elapsed → start a fresh window.
  if (!e || now - e.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: now, lockedUntil: 0 });
    return;
  }

  e.count += 1;
  if (e.count >= MAX_FAILURES) e.lockedUntil = now + LOCK_MS;
}

export function recordSuccess(username: string): void {
  attempts.delete(keyOf(username));
}
