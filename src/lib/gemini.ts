import { GoogleGenAI, type Interactions } from "@google/genai";
import { z } from "zod";
import { SourceError } from "./result";

const TIMEOUT_MS = 30_000;
/** Bir soruda model en fazla bu kadar kez yanıt üretir; sonsuz araç döngüsünü önler. */
const MAX_ROUNDS = 5;

export const geminiModel = () =>
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

type CreateParams = Omit<
  Interactions.CreateModelInteractionParamsNonStreaming,
  "model" | "store" | "stream"
>;

async function createInteraction(params: CreateParams) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new SourceError("missing_key", "GEMINI_API_KEY tanımlı değil");

  const client = new GoogleGenAI({ apiKey });
  return client.interactions
    .create(
      { ...params, model: geminiModel(), store: false },
      // SDK 429'u da tekrar deniyor; sınır doluyken kullanıcı boşuna bekliyordu.
      { timeout_ms: TIMEOUT_MS, retry_codes: ["408", "409", "5XX"] },
    )
    .catch((error: unknown) => {
      throw toSourceError(error);
    });
}

/** Modelden şemaya uyan JSON ister ve yanıtı aynı şemayla doğrular. */
export async function generateStructured<T extends z.ZodType>(options: {
  system: string;
  input: string;
  schema: T;
}): Promise<z.infer<T>> {
  const interaction = await createInteraction({
    system_instruction: options.system,
    input: options.input,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: z.toJSONSchema(options.schema),
    },
  });
  if (!interaction.output_text) {
    throw new SourceError("unavailable", "Gemini boş yanıt döndürdü");
  }
  return options.schema.parse(JSON.parse(interaction.output_text));
}

export type ChatMessage = { role: "user" | "assistant"; text: string };

/**
 * Tool Calling döngüsü: model araç istedikçe çalıştırıp sonucunu geri verir,
 * metin yanıtı gelince biter.
 */
export async function generateWithTools(options: {
  system: string;
  messages: ChatMessage[];
  tools: Interactions.Function[];
  execute: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  /** Testlerin istek sınırına uyması için her istekten önce beklenir. */
  beforeRequest?: () => Promise<void>;
}): Promise<string> {
  const history: Interactions.Step[] = options.messages.map(({ role, text }) => ({
    type: role === "user" ? "user_input" : "model_output",
    content: [{ type: "text", text }],
  }));

  for (let round = 0; round < MAX_ROUNDS; round++) {
    await options.beforeRequest?.();
    const interaction = await createInteraction({
      system_instruction: options.system,
      input: history,
      tools: options.tools,
    });
    const steps = interaction.steps ?? [];
    const calls = steps.filter((step) => step.type === "function_call");
    if (calls.length === 0) {
      if (interaction.output_text) return interaction.output_text;
      throw new SourceError("unavailable", "Gemini boş yanıt döndürdü");
    }

    const results = await Promise.all(
      calls.map(async (call): Promise<Interactions.Step> => ({
        type: "function_result",
        name: call.name,
        call_id: call.id,
        result: [
          {
            type: "text",
            text: JSON.stringify(await options.execute(call.name, call.arguments)),
          },
        ],
      })),
    );
    history.push(...steps, ...results);
  }
  throw new SourceError("unavailable", `Gemini ${MAX_ROUNDS} turda yanıt veremedi`);
}

function toSourceError(error: unknown): SourceError {
  const message = `Gemini: ${error instanceof Error ? error.message : error}`;
  const { status, statusCode } = error as { status?: number; statusCode?: number };
  const code = status ?? statusCode;
  if (code === 429) {
    return new SourceError(/per day/i.test(message) ? "daily_limit" : "rate_limited", message);
  }
  if (code === 401 || code === 403 || /api key not valid/i.test(message)) {
    return new SourceError("invalid_key", message);
  }
  return new SourceError("unavailable", message);
}
