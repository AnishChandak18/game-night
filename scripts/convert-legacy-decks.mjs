import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const legacySource = readFileSync(`${root}legacy/forehead.js`, "utf8");
const decksSource = legacySource.slice(0, legacySource.indexOf("const DIFFS"));
const context = {};
vm.runInNewContext(`${decksSource}\nthis.DECKS = DECKS;`, context);

for (const [id, deck] of Object.entries(context.DECKS)) {
  const words = Object.fromEntries(
    Object.entries(deck.words).map(([difficulty, list]) => [difficulty, list.map((en) => ({ en, hi: null }))]),
  );
  const json = { id, label: deck.label, words };
  writeFileSync(`${root}src/decks/${id}.json`, `${JSON.stringify(json, null, 2)}\n`);
  const counts = Object.entries(words).map(([difficulty, list]) => `${difficulty} ${list.length}`).join(", ");
  console.log(`${id}: ${counts}`);
}
