"use client";

import { useState } from "react";
import { MAX_HISTORY } from "@/lib/chat-limits";
import type { ChatMessage } from "@/lib/gemini";
import type { FailureReason, Result } from "@/lib/result";
import type { ChatAnswer, ToolUse } from "@/lib/stock-chat";
import { Failure } from "./failure";

const SUGGESTIONS = [
  "F/K oranı kaç ve ne anlama geliyor?",
  "Son haberlerde öne çıkan ne?",
  "Son 3 ayda nasıl hareket etti?",
];

const TOOL_LABELS: Record<ToolUse["tool"], string> = {
  get_quote: "fiyat",
  get_company_profile: "şirket profili",
  get_financial_ratios: "finansal oranlar",
  get_price_performance: "dönemsel getiri",
  get_news: "haberler",
  get_sec_filings: "SEC bildirimleri",
};

type Entry = { question: string; reply: ChatAnswer };

export function AskStock({ symbol }: { symbol: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [failure, setFailure] = useState<FailureReason | null>(null);

  async function ask(question: string) {
    setPending(question);
    setFailure(null);
    setInput("");
    const history = entries.flatMap(({ question, reply }): ChatMessage[] => [
      { role: "user", text: question },
      { role: "assistant", text: reply.answer },
    ]);
    const messages = [
      ...history.slice(-MAX_HISTORY),
      { role: "user", text: question },
    ];
    let result: Result<ChatAnswer>;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol, messages }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      result = await response.json();
    } catch {
      result = { ok: false, reason: "unavailable" };
    }
    setPending(null);
    if (result.ok) {
      const reply = result.data;
      setEntries((current) => [...current, { question, reply }]);
    } else {
      setFailure(result.reason);
      // Beklerken yeni bir şey yazıldıysa onu ezme.
      setInput((current) => current || question);
    }
  }

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (question && !pending) void ask(question);
  }

  return (
    <section
      aria-labelledby="ask"
      className="mt-10 rounded-lg border border-line bg-surface p-5"
    >
      <h2 id="ask" className="text-lg font-semibold">
        {symbol} hakkında sor
      </h2>

      <div aria-live="polite">
        {entries.map(({ question, reply }, i) => (
          <div key={i} className="mt-4 border-t border-line pt-4">
            <p className="font-medium">{question}</p>
            <p className="mt-2 max-w-prose whitespace-pre-line">{reply.answer}</p>
            <Sources toolUses={reply.toolUses} />
          </div>
        ))}
        {pending && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="font-medium">{pending}</p>
            <p className="mt-2 text-muted">Yanıt hazırlanıyor…</p>
          </div>
        )}
        {failure && (
          <div className="mt-4">
            <Failure source="Gemini" reason={failure} />
          </div>
        )}
      </div>

      {entries.length === 0 && !pending && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => void ask(suggestion)}
              className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <input
          aria-label={`${symbol} hakkında sorun`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Sorunu yaz"
          maxLength={500}
          autoComplete="off"
          className="min-w-0 flex-1 rounded-md border border-line bg-background px-3 py-2 placeholder:text-muted"
        />
        <button
          disabled={pending !== null || input.trim() === ""}
          className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90 disabled:opacity-50"
        >
          Sor
        </button>
      </form>
      <p className="mt-2 text-sm text-muted">
        Yapay zeka yanıtlar, hata yapabilir. Al, sat önerisi vermez.
      </p>
    </section>
  );
}

function Sources({ toolUses }: { toolUses: ToolUse[] }) {
  const used = [
    ...new Set(
      toolUses.filter((t) => t.ok).map((t) => `${t.symbol} ${TOOL_LABELS[t.tool]}`),
    ),
  ];
  if (used.length === 0) return null;
  return (
    <p className="mt-2 text-sm text-muted">Kullanılan veri: {used.join(", ")}</p>
  );
}
