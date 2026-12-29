"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Change } from "./change";
import { Failure } from "./failure";
import type { Quote } from "@/lib/finnhub";
import { formatPrice } from "@/lib/format";
import type { Result } from "@/lib/result";
import { parseSymbol } from "@/lib/symbol";

const STORAGE_KEY = "borsavi:watchlist";
const CHANGE_EVENT = "borsavi:watchlist-change";
const DEFAULT_LIST = JSON.stringify(["AAPL", "MSFT", "NVDA"]);

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function parseList(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const symbols = value.map((v) => parseSymbol(String(v)));
    return [...new Set(symbols.filter((s) => s !== null))];
  } catch {
    return [];
  }
}

function save(symbols: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function Watchlist() {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY) ?? DEFAULT_LIST,
    () => null,
  );
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (raw === null) return <p className="mt-6 text-muted">Liste yükleniyor…</p>;
  const symbols = parseList(raw);

  function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const symbol = parseSymbol(input);
    if (!symbol) {
      setError("Geçerli bir ABD hisse sembolü yaz, örneğin AAPL.");
      return;
    }
    if (symbols.includes(symbol)) {
      setError(`${symbol} zaten listende.`);
      return;
    }
    save([...symbols, symbol]);
    setInput("");
    setError(null);
  }

  return (
    <>
      <form onSubmit={add} className="mt-6">
        <label htmlFor="symbol" className="text-sm font-medium">
          Hisse sembolü
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="symbol"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="TSLA"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={error !== null}
            aria-describedby={error ? "symbol-error" : undefined}
            className="w-40 rounded-md border border-line bg-surface px-3 py-2 uppercase placeholder:text-muted"
          />
          <button className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90">
            Ekle
          </button>
        </div>
        {error && (
          <p id="symbol-error" role="alert" className="mt-2 text-sm text-loss">
            {error}
          </p>
        )}
      </form>

      {symbols.length === 0 ? (
        <p className="mt-6 text-muted">
          Listen boş. Yukarıdan bir sembol ekleyerek başla.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-surface">
          {symbols.map((symbol) => (
            <Row
              key={symbol}
              symbol={symbol}
              onRemove={() => save(symbols.filter((s) => s !== symbol))}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ symbol, onRemove }: { symbol: string; onRemove: () => void }) {
  const [quote, setQuote] = useState<Result<Quote> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`, {
      signal: controller.signal,
    })
      .then((response) => response.json() as Promise<Result<Quote>>)
      .then(setQuote)
      .catch(() => {
        if (!controller.signal.aborted) {
          setQuote({ ok: false, reason: "unavailable" });
        }
      });
    return () => controller.abort();
  }, [symbol]);

  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <Link
        href={`/hisse/${symbol}`}
        className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-6 gap-y-1 hover:text-accent"
      >
        <span className="w-20 font-semibold">{symbol}</span>
        {quote === null && <span className="text-muted">Yükleniyor…</span>}
        {quote?.ok === false && (
          <span className="text-sm">
            <Failure source="Finnhub" reason={quote.reason} />
          </span>
        )}
        {quote?.ok && (
          <>
            <span className="tabular-nums">{formatPrice(quote.data.price)}</span>
            <Change percent={quote.data.changePercent} />
          </>
        )}
      </Link>
      <button
        onClick={onRemove}
        aria-label={`${symbol} hissesini listeden çıkar`}
        className="rounded-md px-2 py-1 text-sm text-muted hover:text-loss"
      >
        Çıkar
      </button>
    </li>
  );
}
