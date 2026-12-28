import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AskStock } from "@/components/ask-stock";
import { Change } from "@/components/change";
import { Failure } from "@/components/failure";
import { NewsInsight } from "@/components/news-insight";
import {
  getFilings,
  getMetrics,
  getNews,
  getNewsAnalysis,
  getProfile,
  getQuote,
} from "@/lib/data";
import {
  formatDate,
  formatDateTime,
  formatMarketCap,
  formatNumber,
  formatPrice,
} from "@/lib/format";
import { parseSymbol } from "@/lib/symbol";

type Props = PageProps<"/hisse/[symbol]">;

const FORM_NAMES: Record<string, string> = {
  "10-K": "Yıllık rapor",
  "10-Q": "Çeyrek rapor",
  "8-K": "Önemli gelişme",
  "20-F": "Yıllık rapor (yabancı şirket)",
  "6-K": "Ara bildirim (yabancı şirket)",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const symbol = parseSymbol(decodeURIComponent((await params).symbol));
  return { title: symbol ?? "Hisse bulunamadı" };
}

export default function StockPage({ params }: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Stock params={params} />
    </Suspense>
  );
}

async function Stock({ params }: Pick<Props, "params">) {
  const symbol = parseSymbol(decodeURIComponent((await params).symbol));
  if (!symbol) notFound();

  return (
    <>
      <Suspense fallback={<Loading />}>
        <Summary symbol={symbol} />
      </Suspense>
      <AskStock key={symbol} symbol={symbol} />
      <div className="mt-10 grid gap-10 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="news">
          <h2 id="news" className="mb-3 text-lg font-semibold">
            Son 7 günün haberleri
          </h2>
          <Suspense fallback={<Loading />}>
            <News symbol={symbol} />
          </Suspense>
        </section>
        <section aria-labelledby="filings">
          <h2 id="filings" className="mb-3 text-lg font-semibold">
            SEC bildirimleri
          </h2>
          <Suspense fallback={<Loading />}>
            <Filings symbol={symbol} />
          </Suspense>
        </section>
      </div>
    </>
  );
}

function Loading() {
  return <p className="text-muted">Yükleniyor…</p>;
}

async function Summary({ symbol }: { symbol: string }) {
  const [quote, profile, metrics] = await Promise.all([
    getQuote(symbol),
    getProfile(symbol),
    getMetrics(symbol),
  ]);

  const stats: [string, string][] = [];
  if (profile.ok && profile.data.marketCap !== null) {
    const { marketCap, currency } = profile.data;
    stats.push(["Piyasa değeri", formatMarketCap(marketCap, currency)]);
  }
  if (metrics.ok) {
    const { peRatio, netMargin, yearLow, yearHigh } = metrics.data;
    if (peRatio !== null) stats.push(["F/K oranı", formatNumber(peRatio)]);
    if (netMargin !== null) stats.push(["Net kâr marjı", `%${formatNumber(netMargin)}`]);
    if (yearLow !== null && yearHigh !== null) {
      stats.push(["52 hafta aralığı", `${formatPrice(yearLow)} – ${formatPrice(yearHigh)}`]);
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">
        {profile.ok ? `${profile.data.name} (${symbol})` : symbol}
      </h1>
      {profile.ok && (
        <p className="mt-1 text-muted">
          {[profile.data.industry, profile.data.exchange].filter(Boolean).join(", ")}
        </p>
      )}
      <div className="mt-4">
        {quote.ok ? (
          <>
            <p className="flex items-baseline gap-3">
              <span className="text-4xl font-semibold tabular-nums">
                {formatPrice(quote.data.price)}
              </span>
              <Change percent={quote.data.changePercent} />
            </p>
            <p className="mt-1 text-sm text-muted">
              {formatDateTime(quote.data.time)} (İstanbul), kaynak: Finnhub
            </p>
          </>
        ) : (
          <Failure source="Finnhub" reason={quote.reason} />
        )}
      </div>
      {stats.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

async function News({ symbol }: { symbol: string }) {
  const [news, profile] = await Promise.all([getNews(symbol), getProfile(symbol)]);
  if (!news.ok) return <Failure source="Finnhub" reason={news.reason} />;
  if (news.data.length === 0) {
    return <p className="text-muted">Bu hafta haber çıkmamış.</p>;
  }

  const company = profile.ok ? `${profile.data.name} (${symbol})` : symbol;
  // Beklenmiyor: haberler hemen görünür, analiz hazır olunca altlarına eklenir.
  const analysis = getNewsAnalysis(
    company,
    news.data.map(({ headline, summary }) => ({ headline, summary })),
  );

  return (
    <>
      <div className="mb-3 text-sm text-muted">
        <Suspense fallback={<p role="status">Yapay zeka haberleri okuyor…</p>}>
          <AnalysisStatus analysis={analysis} />
        </Suspense>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {news.data.map((item, index) => (
          <li key={item.id} className="py-4">
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium hover:text-accent hover:underline"
            >
              {item.headline}
            </a>
            <p className="mt-1 text-sm text-muted">
              {item.source}, {formatDateTime(item.publishedAt)}
            </p>
            <Suspense>
              <NewsInsight analysis={analysis} index={index} />
            </Suspense>
          </li>
        ))}
      </ul>
    </>
  );
}

async function AnalysisStatus({
  analysis,
}: {
  analysis: ReturnType<typeof getNewsAnalysis>;
}) {
  const result = await analysis;
  if (!result.ok) return <Failure source="Gemini" reason={result.reason} />;
  return (
    <p>
      Özet ve etki değerlendirmesi yapay zeka tarafından, haberin yalnızca başlığı
      ve kısa özetinden üretildi. Hatalı olabilir.
    </p>
  );
}

async function Filings({ symbol }: { symbol: string }) {
  const filings = await getFilings(symbol);
  if (!filings.ok) return <Failure source="SEC" reason={filings.reason} />;
  if (filings.data.length === 0) {
    return <p className="text-muted">Yakın tarihli bildirim yok.</p>;
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {filings.data.map((filing) => (
        <li key={filing.accessionNumber} className="py-3">
          <a
            href={filing.url}
            target="_blank"
            rel="noreferrer"
            className="font-medium hover:text-accent hover:underline"
          >
            {FORM_NAMES[filing.form]} ({filing.form})
          </a>
          <p className="mt-0.5 text-sm text-muted">{formatDate(filing.filedAt)}</p>
        </li>
      ))}
    </ul>
  );
}
