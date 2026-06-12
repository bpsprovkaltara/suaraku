import type { NextResponse } from "next/server";

import { mapErrorToHttp } from "./map-error-to-http";

// Wraps a route handler so thrown AppErrors (and unknown throws) become HTTP
// responses centrally — kills the repeated try/catch in every endpoint.
export function withErrorMapping<A extends unknown[]>(
  handler: (...args: A) => Promise<NextResponse>,
): (...args: A) => Promise<NextResponse> {
  return async (...args: A) => {
    try {
      return await handler(...args);
    } catch (error) {
      return mapErrorToHttp(error);
    }
  };
}
