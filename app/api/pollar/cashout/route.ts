import { NextResponse } from "next/server";
import { handlePollarCashoutRequest } from "./handler";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const result = await handlePollarCashoutRequest(body);
  return NextResponse.json(result.body, { status: result.status });
}
