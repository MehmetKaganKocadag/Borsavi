import type { Interactions } from "@google/genai";

/** Modelin çağırabildiği araçlar. Açıklamalar da promptun parçasıdır. */
const descriptions = {
  get_quote:
    "Hissenin son fiyatını, günlük değişimini ve günün en yüksek ve en düşük fiyatını getirir.",
  get_company_profile: "Şirketin adını, sektörünü, borsasını ve piyasa değerini getirir.",
  get_financial_ratios:
    "Şirketin F/K oranını, net kâr marjını ve 52 haftalık en yüksek ve en düşük fiyatını getirir. Başka oran içermez.",
  get_price_performance:
    "Hissenin geçmiş hareketini getirir: son 5 gün, ay başı, 13 hafta (3 ay), 26 hafta (6 ay), yılbaşı ve 52 haftadan (1 yıl) bugüne yüzde değişim, 52 haftanın en yüksek ve en düşük fiyatı ile tarihleri. Borsanın geneli için SPY (S&P 500'ü izleyen fon), Nasdaq için QQQ (Nasdaq 100'ü izleyen fon) sembolüyle çağrılır. Gün gün fiyat içermez.",
  get_news: "Şirketle ilgili son 7 günün haberlerinin başlık ve kısa özetlerini getirir.",
  get_sec_filings:
    "Şirketin SEC'e yaptığı son bildirimlerin türünü ve tarihini getirir: 10-K yıllık rapor, 10-Q çeyrek rapor, 8-K önemli gelişme. Bildirimlerin içeriğini getirmez.",
};

export type ToolName = keyof typeof descriptions;

export const isToolName = (name: string): name is ToolName => name in descriptions;

export const tools: Interactions.Function[] = Object.entries(descriptions).map(
  ([name, description]) => ({
    type: "function",
    name,
    description,
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "ABD borsasındaki hisse sembolü, örneğin AAPL",
        },
      },
      required: ["symbol"],
    },
  }),
);
