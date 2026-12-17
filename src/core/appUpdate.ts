import { useSyncExternalStore } from "react";
import { createExternalStore } from "./externalStore.ts";

type ApplyUpdate = () => Promise<void>;

const pendingUpdate = createExternalStore<ApplyUpdate | null>(null);

export function announceUpdate(applyUpdate: ApplyUpdate): void {
  pendingUpdate.set(applyUpdate);
}

export function usePendingUpdate(): ApplyUpdate | null {
  return useSyncExternalStore(pendingUpdate.subscribe, pendingUpdate.get, () => null);
}
