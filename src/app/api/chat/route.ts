import { z } from "zod";
import { MAX_HISTORY } from "@/lib/chat-limits";
import * as data from "@/lib/data";
import { toResult, type Result } from "@/lib/result";
import { answerQuestion, type ChatAnswer } from "@/lib/stock-chat";
import { parseSymbol } from "@/lib/symbol";

const requestSchema = z.object({
  symbol: z.string(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().trim().min(1).max(4000),
      }),
    )
    .min(1)
    .max(MAX_HISTORY + 1),
});

export async function POST(request: Request) {
  const body = requestSchema.safeParse(await request.json().catch(() => null));
  const symbol = body.success ? parseSymbol(body.data.symbol) : null;
  if (!body.success || !symbol) {
    return Response.json({ error: "Geçersiz istek" }, { status: 400 });
  }
  const { messages } = body.data;
  const result: Result<ChatAnswer> = await toResult(() =>
    answerQuestion({ symbol, messages, data }),
  );
  return Response.json(result);
}
