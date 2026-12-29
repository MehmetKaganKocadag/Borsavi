"use server";

import { isSetName, labelSchema, type Label, type SetName } from "@/lib/labels";
import { labelingEnabled, readDataset, writeDataset } from "./dataset";

export async function saveLabel(set: SetName, id: string, label: Label): Promise<void> {
  if (!labelingEnabled) throw new Error("Etiketleme yalnızca geliştirmede açık");
  if (!isSetName(set)) throw new Error("Bilinmeyen test seti");
  const parsed = labelSchema.parse(label);
  // Okuma ve yazma senkron: art arda gelen kayıtlar birbirini ezemez.
  const items = readDataset(set);
  const item = items.find((i) => i.id === id);
  if (!item) throw new Error(`Haber bulunamadı: ${id}`);
  item.label = parsed;
  writeDataset(set, items);
}
