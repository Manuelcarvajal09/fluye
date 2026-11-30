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
  // Sustituciones completas (frase original nueva): van después de las correcciones de traducción y mandan sobre ellas.
  if (/^ex-swap-\d+\.json$/.test(f))
    for (const [id, v] of Object.entries(read(join(DIR, f)))) {
      if (!ids.has(id)) throw new Error(`id desconocido ${id} en ${f}`);
      for (const [n, x] of Object.entries(v)) {
        if (!x?.en || !x?.es) throw new Error(`sustitución incompleta ${id}#${n} en ${f}`);
        (exOut[id] ??= {})[n] = { en: x.en.trim(), es: x.es.trim() };
        ex++;
      }
    }
  if (/^ex-fix-\d+\.json$/.test(f))
    for (const [id, v] of Object.entries(read(join(DIR, f)))) {
      if (!ids.has(id)) throw new Error(`id desconocido ${id} en ${f}`);
      // Una corrección de traducción no pisa una frase ya sustituida.
      for (const [n, t] of Object.entries(v)) if (typeof exOut[id]?.[n] !== "object") (exOut[id] ??= {})[n] = t;
      ex += Object.keys(v).length;
    }
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("content/catalog/es-revisado.json", JSON.stringify(sorted(esOut), null, 1) + "\n");
writeFileSync("content/catalog/ex-revisado.json", JSON.stringify(sorted(exOut), null, 1) + "\n");
console.log(`revisión: ${es} traducciones y ${ex} ejemplos fusionados (${Object.keys(esOut).length} y ${Object.values(exOut).reduce((a, x) => a + Object.keys(x).length, 0)} en total)`);
