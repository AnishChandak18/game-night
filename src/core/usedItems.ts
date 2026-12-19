import { isRecord } from "./isRecord.ts";

export type UsedItems = Record<string, string[]>;

// Older saves kept a separate list per difficulty ("food:easy"), which let words come back when it changed.
export function restoreUsed(saved: unknown): UsedItems {
  const used: UsedItems = {};
  if (!isRecord(saved)) return used;
  for (const [key, items] of Object.entries(saved)) {
    if (!Array.isArray(items)) continue;
    const pool = key.split(":")[0] ?? key;
    const words = items.filter((item): item is string => typeof item === "string");
    used[pool] = [...new Set([...(used[pool] ?? []), ...words])];
  }
  return used;
}
