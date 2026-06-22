import { NextResponse } from "next/server";

import type { ErrorCode } from "@/shared-kernel/error-code";
import { isAppError } from "@/application/errors";
import { logError } from "@/infrastructure/logging/logger";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  AUTHENTICATION: 401,
  AUTHORIZATION: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

export type ErrorContext = { method?: string; path?: string };

// Single funnel: AppError (domain error) → HTTP status + envelope. Anything
// unexpected becomes an opaque 500 so internals never leak to the client — but
// is logged with its stack first so the failure is never silent.
export function mapErrorToHttp(error: unknown, context?: ErrorContext): NextResponse {
  if (isAppError(error)) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details ?? undefined,
        },
      },
      { status: STATUS[error.code] },
    );
  }

  logError("Unhandled error at HTTP boundary", { ...context }, error);
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Terjadi kesalahan internal." } },
    { status: 500 },
  );
}
