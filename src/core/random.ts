export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = shuffled[index] as T;
    shuffled[index] = shuffled[swapIndex] as T;
    shuffled[swapIndex] = current;
  }
  return shuffled;
}

export function drawUnused(
  pool: readonly string[],
  used: readonly string[],
  seed: number,
): { item: string; used: string[] } | null {
  const fresh = pool.filter((item) => !used.includes(item));
  const isRefill = fresh.length === 0;
  const last = used.at(-1);
  const candidates = isRefill ? pool.filter((item) => pool.length === 1 || item !== last) : fresh;
  const item = seededShuffle(candidates, seed)[0];
  return item === undefined ? null : { item, used: [...(isRefill ? used.filter((word) => !pool.includes(word)) : used), item] };
}
