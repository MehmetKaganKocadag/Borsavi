import { fetchJson } from "./http";
import { SourceError } from "./result";

export type Filing = {
  accessionNumber: string;
  form: string;
  /** YYYY-MM-DD */
  filedAt: string;
  url: string;
};

const FORMS = new Set(["10-K", "10-Q", "8-K", "20-F", "6-K"]);

/**
 * Sembol -> CIK listesi www.sec.gov'da ve iletişim bilgisi içermeyen isteklere
 * 403 dönüyor. Popüler hisseler SEC_USER_AGENT olmadan da çalışsın diye burada.
 */
const KNOWN_CIKS: Record<string, number> = {
  AAPL: 320193,
  AMZN: 1018724,
  GOOGL: 1652044,
  META: 1326801,
  MSFT: 789019,
  NVDA: 1045810,
  TSLA: 1318605,
};

function headers() {
  return {
    "User-Agent":
      process.env.SEC_USER_AGENT || "stock-tracker-student-project/0.1",
  };
}

async function findCik(symbol: string): Promise<number> {
  if (KNOWN_CIKS[symbol]) return KNOWN_CIKS[symbol];
  if (!process.env.SEC_USER_AGENT) {
    throw new SourceError("missing_key", "SEC_USER_AGENT tanımlı değil");
  }
  const companies = await fetchJson<
    Record<string, { cik_str: number; ticker: string }>
  >("SEC", "https://www.sec.gov/files/company_tickers.json", headers());
  const ticker = symbol.replace(".", "-");
  const match = Object.values(companies).find((c) => c.ticker === ticker);
  if (!match) throw new SourceError("not_found", `${symbol} için CIK yok`);
  return match.cik_str;
}

export async function fetchFilings(
  symbol: string,
  limit = 8,
): Promise<Filing[]> {
  const cik = await findCik(symbol);
  const { filings } = await fetchJson<{
    filings: {
      recent: {
        accessionNumber: string[];
        form: string[];
        filingDate: string[];
        primaryDocument: string[];
      };
    };
  }>(
    "SEC",
    `https://data.sec.gov/submissions/CIK${String(cik).padStart(10, "0")}.json`,
    headers(),
  );

  const { accessionNumber, form, filingDate, primaryDocument } = filings.recent;
  return accessionNumber
    .map((id, i) => ({
      accessionNumber: id,
      form: form[i],
      filedAt: filingDate[i],
      url: `https://www.sec.gov/Archives/edgar/data/${cik}/${id.replaceAll("-", "")}/${primaryDocument[i]}`,
    }))
    .filter((f) => FORMS.has(f.form))
    .slice(0, limit);
}
