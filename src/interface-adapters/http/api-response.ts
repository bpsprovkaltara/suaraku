import { NextResponse } from "next/server";

// Uniform success envelopes. Every successful API v1 response is `{ data }`.

export function ok<T>(data: T): NextResponse {
  return NextResponse.json({ data }, { status: 200 });
}

export function created<T>(data: T): NextResponse {
  return NextResponse.json({ data }, { status: 201 });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}
