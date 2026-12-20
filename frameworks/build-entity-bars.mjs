// Precompute the bars of the entity popularity chart (#entity-popularity).
// Rank every Wikidata entity once across data/q2.json through q12.json by English Wikipedia
// pageviews, split the ranks into equal bins, and keep one entity per bin: the most viewed one,
// so each bar's height is that entity's pageviews. A bin holding a highlighted director keeps
// the director instead, so the labelled dots sit on their own bars.
// Run `node frameworks/build-entity-bars.mjs` after updating the evaluation files.
import { readFileSync, writeFileSync } from "node:fs";

const BARS = 160;
const SCALE_MAX = 2e8;  // the top gridline of the chart; the vertical axis is (views / max)^(1/4)
const PINNED = ["Q3371986", "Q508224", "Q15720731", "Q169069", "Q5974547"];  // Peele, Talalay, Thiessen, Troška, Artola

const entities = new Map();
for (let hops = 2; hops <= 12; hops++) {
  const file = new URL(`../data/q${hops}.json`, import.meta.url);
  for (const {n} of JSON.parse(readFileSync(file, "utf8")))
    for (const [name, views, qid] of n) if (qid && views != null) entities.set(qid, [name, views]);
}
// Most viewed first; ties keep a stable order by Wikidata ID.
const ranked = [...entities].sort((a, b) => b[1][1] - a[1][1] || a[0].localeCompare(b[0], "en"));
const n = ranked.length;
const rankOf = new Map(ranked.map(([qid], i) => [qid, i]));
for (const qid of PINNED) if (!rankOf.has(qid)) throw new Error(`pinned entity ${qid} is not in the data`);

const bars = [];
for (let b = 0; b < BARS; b++) {
  const start = Math.round(b * n / BARS), end = Math.round((b + 1) * n / BARS);
  const pinned = PINNED.map(q => rankOf.get(q)).find(r => r >= start && r < end);
  const rank = pinned ?? start;
  const [qid, [name, views]] = ranked[rank];
  bars.push([start, end, rank, name, views, qid]);
}

const out = new URL("entity-bars.json", import.meta.url);
writeFileSync(out, JSON.stringify({n, max: SCALE_MAX, bars}) + "\n");
console.log(`${n} entities in ${BARS} bars → ${out.pathname}`);
