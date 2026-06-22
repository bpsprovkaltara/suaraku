import type { NextResponse } from "next/server";

import { mapErrorToHttp, type ErrorContext } from "./map-error-to-http";

// Pull request method/url from the first handler arg when it looks like a
// Request, so unexpected-error logs carry route context.
function contextFrom(args: unknown[]): ErrorContext | undefined {
  const req = args[0];
  if (req instanceof Request) {
    try {
      return { method: req.method, path: new URL(req.url).pathname };
    } catch {
      return { method: req.method };
    }
  }
  return undefined;
}

// Wraps a route handler so thrown AppErrors (and unknown throws) become HTTP
// responses centrally — kills the repeated try/catch in every endpoint.
export function withErrorMapping<A extends unknown[]>(
  handler: (...args: A) => Promise<NextResponse>,
): (...args: A) => Promise<NextResponse> {
  return async (...args: A) => {
    try {
      return await handler(...args);
    } catch (error) {
      return mapErrorToHttp(error, contextFrom(args));
    }
  };
}
