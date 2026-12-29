import { tools } from "./tools";
import * as v1 from "./v1";
import * as v2 from "./v2";
import * as v3 from "./v3";
import * as v4 from "./v4";
import * as v5 from "./v5";
import * as v6 from "./v6";

export const versions = {
  v1: v1.system,
  v2: v2.system,
  v3: v3.system,
  v4: v4.system,
  v5: v5.system,
  v6: v6.system,
};
export type Version = keyof typeof versions;

export const activeVersion: Version = "v6";

/** Araç tanımları da promptun parçası: eski sürümler kendi araçlarıyla ölçülür. */
const withoutPerformance: Version[] = ["v1", "v2", "v3", "v4"];

export const toolsFor = (version: Version) =>
  withoutPerformance.includes(version)
    ? tools.filter((tool) => tool.name !== "get_price_performance")
    : tools;

/** Sayfadaki hisse ve tarih her istekte değiştiği için prompttan ayrı eklenir. */
export function buildSystem(version: Version, symbol: string, now: Date): string {
  const today = now.toLocaleDateString("tr-TR", {
    dateStyle: "long",
    timeZone: "Europe/Istanbul",
  });
  return `${versions[version]}

# Bağlam
Bugün ${today}. Kullanıcı ${symbol} hissesinin sayfasında. Başka şirket belirtmezse sorusu ${symbol} hakkındadır.`;
}
