import type { NextRequest } from "next/server";
import { getQuote } from "@/lib/data";
import type { Quote } from "@/lib/finnhub";
import type { Result } from "@/lib/result";
import { parseSymbol } from "@/lib/symbol";

export async function GET(request: NextRequest) {
  const symbol = parseSymbol(request.nextUrl.searchParams.get("symbol") ?? "");
  const result: Result<Quote> = symbol
    ? await getQuote(symbol)
    : { ok: false, reason: "not_found" };
  return Response.json(result);
}
