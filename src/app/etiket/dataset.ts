import "server-only";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { datasetSchema, SETS, type LabeledNews, type SetName } from "@/lib/labels";

const fileOf = (set: SetName) => path.join(process.cwd(), "tests/news", SETS[set].file);

export const labelingEnabled = process.env.NODE_ENV === "development";

export const readDataset = (set: SetName): LabeledNews[] =>
  datasetSchema.parse(JSON.parse(readFileSync(fileOf(set), "utf8")));

export const writeDataset = (set: SetName, items: LabeledNews[]) =>
  writeFileSync(fileOf(set), `${JSON.stringify(items, null, 2)}\n`);
