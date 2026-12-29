/** Gemini'nin ücretsiz sınırı dakikada 15 istek; biri pay olarak bırakıldı. */
const REQUESTS_PER_MINUTE = 14;

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const sent: number[] = [];

export async function waitForSlot() {
  for (;;) {
    const oldest = sent.at(-REQUESTS_PER_MINUTE);
    const wait = oldest === undefined ? 0 : oldest + 61_000 - Date.now();
    if (wait <= 0) break;
    await sleep(wait);
  }
  sent.push(Date.now());
}
