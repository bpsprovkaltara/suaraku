import { NextResponse } from "next/server";

import type { ErrorCode } from "@/shared-kernel/error-code";
import { isAppError } from "@/application/errors";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  AUTHENTICATION: 401,
  AUTHORIZATION: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

// Single funnel: AppError (domain error) → HTTP status + envelope. Anything
// unexpected becomes an opaque 500 so internals never leak to the client.
export function mapErrorToHttp(error: unknown): NextResponse {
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

  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Terjadi kesalahan internal." } },
    { status: 500 },
  );
}
