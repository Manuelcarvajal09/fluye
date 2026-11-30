// Junta las correcciones de traducción revisadas (fix-*.json y ex-fix-*.json de una carpeta de trabajo) en
// content/catalog/es-revisado.json y content/catalog/ex-revisado.json, que build-catalog.mjs aplica encima de la fuente.
// Uso: node scripts/catalog/merge-revision.mjs <carpeta>
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [DIR] = process.argv.slice(2);
if (!DIR) throw new Error("Uso: merge-revision.mjs <carpeta>");
const ids = new Set(readFileSync("content/catalog/lemmas.jsonl", "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id));
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const esOut = read("content/catalog/es-revisado.json");
const exOut = read("content/catalog/ex-revisado.json");
let es = 0;
let ex = 0;
for (const f of readdirSync(DIR).sort()) {
  if (/^fix-\d+\.json$/.test(f))
    for (const [id, v] of Object.entries(read(join(DIR, f)))) {
      if (!ids.has(id)) throw new Error(`id desconocido ${id} en ${f}`);
      const t = String(v.es ?? v).trim();
      if (t) (esOut[id] = t), es++;
    }
  if (/^ex-fix-\d+\.json$/.test(f))
    for (const [id, v] of Object.entries(read(join(DIR, f)))) {
      if (!ids.has(id)) throw new Error(`id desconocido ${id} en ${f}`);
      exOut[id] = { ...(exOut[id] ?? {}), ...v };
      ex += Object.keys(v).length;
    }
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("content/catalog/es-revisado.json", JSON.stringify(sorted(esOut), null, 1) + "\n");
writeFileSync("content/catalog/ex-revisado.json", JSON.stringify(sorted(exOut), null, 1) + "\n");
console.log(`revisión: ${es} traducciones y ${ex} ejemplos fusionados (${Object.keys(esOut).length} y ${Object.values(exOut).reduce((a, x) => a + Object.keys(x).length, 0)} en total)`);
