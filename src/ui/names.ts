export function initialsOf(name: string, letterCount: 1 | 2): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const [first = "", second] = words;
  if (letterCount === 1) return Array.from(first)[0]?.toUpperCase() ?? "?";
  if (second) return `${Array.from(first)[0] ?? ""}${Array.from(second)[0] ?? ""}`.toUpperCase();
  const letters = Array.from(first).slice(0, 2).join("");
  return letters ? letters.toUpperCase() : "?";
}

export function describeGroup(names: readonly string[], maxNamed: number): string {
  if (names.length <= maxNamed) {
    if (names.length <= 1) return names.join("");
    return `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
  }
  return `${names.slice(0, maxNamed).join(", ")} and ${names.length - maxNamed} more`;
}
