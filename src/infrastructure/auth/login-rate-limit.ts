import { prisma } from "@/infrastructure/database/prisma/client";
import { logError } from "@/infrastructure/logging/logger";

// Postgres-backed brute-force throttle for credential login. Falls back to an
// in-memory Map if the DB is unreachable so login is never blocked by the
// throttle store itself.

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

type Entry = { count: number; firstAt: number; lockedUntil: number };
const memory = new Map<string, Entry>();

function keyOf(username: string): string {
  return username.trim().toLowerCase();
}

function memoryIsLocked(key: string, now: number): boolean {
  const e = memory.get(key);
  return !!e && e.lockedUntil > now;
}

function memoryRecordFailure(key: string, now: number): void {
  const e = memory.get(key);
  if (!e || now - e.firstAt > WINDOW_MS) {
    memory.set(key, { count: 1, firstAt: now, lockedUntil: 0 });
    return;
  }
  e.count += 1;
  if (e.count >= MAX_FAILURES) e.lockedUntil = now + LOCK_MS;
}

export async function isLocked(username: string): Promise<boolean> {
  const key = keyOf(username);
  const now = Date.now();
  try {
    const row = await prisma.loginThrottle.findUnique({ where: { username: key } });
    if (!row) return false;
    if (row.lockedUntil && row.lockedUntil.getTime() > now) return true;
    return false;
  } catch (e) {
    logError("LoginThrottle isLocked fallback to memory", { username: key }, e);
    return memoryIsLocked(key, now);
  }
}

export async function recordFailure(username: string): Promise<void> {
  const key = keyOf(username);
  const now = Date.now();
  try {
    const row = await prisma.loginThrottle.findUnique({ where: { username: key } });
    if (!row || now - row.windowStart.getTime() > WINDOW_MS) {
      await prisma.loginThrottle.upsert({
        where: { username: key },
        create: { username: key, failures: 1, windowStart: new Date(now), lockedUntil: null },
        update: { failures: 1, windowStart: new Date(now), lockedUntil: null },
      });
      return;
    }
    const failures = row.failures + 1;
    const lockedUntil =
      failures >= MAX_FAILURES ? new Date(now + LOCK_MS) : row.lockedUntil;
    await prisma.loginThrottle.update({
      where: { username: key },
      data: { failures, lockedUntil },
    });
  } catch (e) {
    logError("LoginThrottle recordFailure fallback to memory", { username: key }, e);
    memoryRecordFailure(key, now);
  }
}

export async function recordSuccess(username: string): Promise<void> {
  const key = keyOf(username);
  try {
    await prisma.loginThrottle.deleteMany({ where: { username: key } });
  } catch (e) {
    logError("LoginThrottle recordSuccess fallback to memory", { username: key }, e);
    memory.delete(key);
  }
}
