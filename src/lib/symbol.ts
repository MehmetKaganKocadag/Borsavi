/** Geçerliyse büyük harfli sembolü, değilse null döndürür. Örnek: "brk.b" -> "BRK.B" */
export function parseSymbol(input: string): string | null {
  const symbol = input.trim().toUpperCase();
  return /^[A-Z]{1,6}([.-][A-Z]{1,2})?$/.test(symbol) ? symbol : null;
}
