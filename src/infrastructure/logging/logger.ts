// Minimal structured logger — no external dependency. Emits one JSON line per
// event to the process console so Next.js server logs / log shippers can parse
// it. Used at the HTTP error funnel so unexpected failures stop being silent.

type LogContext = {
  method?: string;
  path?: string;
  code?: string;
  [key: string]: unknown;
};

type Level = "warn" | "error";

function emit(level: Level, msg: string, context?: LogContext, err?: unknown): void {
  const line: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    msg,
    ...context,
  };
  if (err instanceof Error) {
    line.error = err.message;
    line.stack = err.stack;
  } else if (err !== undefined) {
    line.error = String(err);
  }
  const sink = level === "error" ? console.error : console.warn;
  sink(JSON.stringify(line));
}

export function logError(msg: string, context?: LogContext, err?: unknown): void {
  emit("error", msg, context, err);
}

export function logWarn(msg: string, context?: LogContext, err?: unknown): void {
  emit("warn", msg, context, err);
}
