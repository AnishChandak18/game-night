import { isRecord } from "./isRecord.ts";

export type UsedItems = Record<string, string[]>;

export function restoreUsed(saved: unknown): UsedItems {
  const used: UsedItems = {};
  if (!isRecord(saved)) return used;
  for (const [key, items] of Object.entries(saved)) {
    if (Array.isArray(items)) used[key] = items.filter((item): item is string => typeof item === "string");
  }
  return used;
}
