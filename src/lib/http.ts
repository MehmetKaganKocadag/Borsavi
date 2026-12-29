import { SourceError } from "./result";

const TIMEOUT_MS = 10_000;

export async function fetchJson<T>(
  source: string,
  url: string | URL,
  headers: Record<string, string>,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new SourceError("unavailable", `${source}: bağlantı kurulamadı`);
  }

  if (response.ok) return (await response.json()) as T;

  const message = `${source}: HTTP ${response.status}`;
  if (response.status === 401) throw new SourceError("invalid_key", message);
  if (response.status === 404) throw new SourceError("not_found", message);
  if (response.status === 429) throw new SourceError("rate_limited", message);
  throw new SourceError("unavailable", message);
}
