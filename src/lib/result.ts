export type FailureReason =
  | "missing_key"
  | "invalid_key"
  | "rate_limited"
  | "daily_limit"
  | "not_found"
  | "unavailable";

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; reason: FailureReason };

export class SourceError extends Error {
  constructor(
    public readonly reason: FailureReason,
    message: string,
  ) {
    super(message);
    this.name = "SourceError";
  }
}

/** Hataları değere çevirir; böylece bir kaynağın çökmesi tüm sayfayı düşürmez. */
export async function toResult<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof SourceError) return { ok: false, reason: error.reason };
    console.error(error);
    return { ok: false, reason: "unavailable" };
  }
}
