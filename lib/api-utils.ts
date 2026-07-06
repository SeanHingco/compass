import { NextRequest, NextResponse } from "next/server";

// Wraps a route handler so unexpected errors (missing API key, LLM failures,
// malformed JSON output) come back as JSON the client can display, instead of
// an empty 500 body.

export function withErrors(
  handler: (req: NextRequest) => Promise<NextResponse>
): (req: NextRequest) => Promise<NextResponse> {
  return async (req) => {
    try {
      return await handler(req);
    } catch (e) {
      console.error("[compass] route error:", e);
      const message = e instanceof Error ? e.message : "Unexpected error";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
