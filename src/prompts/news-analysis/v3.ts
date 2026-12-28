import * as v2 from "./v2";

/**
 * v3: v2 + few-shot.
 * Şirketler uydurma: gerçek şirketler modelin ön bilgisini, test setindeki
 * haberler ise ölçümü etkilerdi.
 */
const examples = [
  {
    company: "Norvane Foods Inc (NRVF)",
    headline: "Senator Presses Norvane Foods Over Imports From Supplier Charged With Fraud",
    summary: "Prosecutors will charge a supplier that sold $900 million of goods to Norvane.",
    output: {
      relevance: "direct",
      reason: "Suçlanan tedarikçi olsa da şirketin yetkililere hesap vermesi gerekiyor, bu da yasal risk ve itibar kaybı doğuruyor.",
      impact: "negative",
      summary: "Norvane'e 900 milyon dolarlık ürün satan bir tedarikçiye dolandırıcılıktan dava açılacak ve bir senatör şirketten açıklama istiyor.",
    },
  },
  {
    company: "Norvane Foods Inc (NRVF)",
    headline: "Norvane-Backed Startup Pellio to Present Growth Plans at Investor Day",
    summary: "Pellio will outline its strategy for plant-based snacks next week.",
    output: {
      relevance: "indirect",
      reason: "Norvane yalnızca destekçi olarak anılıyor, şirket için yeni bir gelir, anlaşma veya sonuç yok.",
      impact: "neutral",
      summary: "Norvane'in desteklediği Pellio, bitkisel atıştırmalık stratejisini gelecek hafta yatırımcılara anlatacak.",
    },
  },
  {
    company: "Calder Rail Corp (CLDR)",
    headline: "Calder Rail Profit Jumps 40%, but Company Loses Its Largest Customer",
    summary: "Quarterly profit beat forecasts while a contract worth a fifth of sales was not renewed.",
    output: {
      relevance: "direct",
      reason: "Güçlü kâr artışını, satışların beşte birini getiren müşterinin kaybı dengeliyor.",
      impact: "neutral",
      summary: "Calder Rail'in kârı %40 arttı, ama şirket satışlarının beşte birini oluşturan sözleşmeyi yenileyemedi.",
    },
  },
  {
    company: "Calder Rail Corp (CLDR)",
    headline: "City of Marlow Approves $3 Billion Transit Budget",
    summary: "The plan covers new stations, road repairs and 60 train cars from Calder Rail.",
    output: {
      relevance: "indirect",
      reason: "Haberin konusu şehir bütçesi, ama içindeki 60 vagonluk alım şirkete yeni gelir getirecek.",
      impact: "positive",
      summary: "Marlow şehri 3 milyar dolarlık ulaşım bütçesini onayladı, bütçede Calder Rail'den alınacak 60 vagon da var.",
    },
  },
  {
    company: "Calder Rail Corp (CLDR)",
    headline: "Calder & Sons Opens Third Bakery in Leeds",
    summary: "The family-run bakery chain will hire 25 people.",
    output: {
      relevance: "none",
      reason: "Adı benzeyen başka bir işletme, demiryolu şirketiyle bağı yok.",
      impact: "neutral",
      summary: "Calder & Sons adlı aile fırını Leeds'te üçüncü şubesini açıyor.",
    },
  },
];

export const system = `${v2.system}

# Örnekler
Örneklerdeki şirketler uydurmadır. Karar biçimini örnek al, içeriği kullanma.

${examples
  .map(
    ({ output, ...news }) =>
      `Girdi: ${JSON.stringify(news)}\nKarar: ${JSON.stringify(output)}`,
  )
  .join("\n\n")}`;
