const LOCALE = "tr-TR";

export const formatPrice = (value: number) =>
  `${value.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0$`;

export const formatNumber = (value: number) =>
  value.toLocaleString(LOCALE, { maximumFractionDigits: 2 });

export const formatPercent = (value: number) =>
  (value / 100).toLocaleString(LOCALE, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });

/** Finnhub piyasa değerini milyon olarak veriyor. */
export const formatMarketCap = (millions: number, currency: string) =>
  `${(millions * 1e6).toLocaleString(LOCALE, { notation: "compact", maximumFractionDigits: 2 })} ${currency}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
