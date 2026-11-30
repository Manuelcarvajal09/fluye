// Integra las ilustraciones del vocabulario esencial (Codex, tandas N1–N3: <id>.png de 256 × 256) en public/ui/palabras/.
// Guarda la lista en content/lists/word-img.json (también bajo el id con el que se estudia si la entrada es duplicada),
// para que la tarjeta y la sesión muestren la ilustración en lugar del emoji.
// Uso: node scripts/arte/import-vocab.mjs <carpeta extraída del ZIP> [<otra carpeta> …]
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dirs = process.argv.slice(2);
if (!dirs.length) throw new Error("Uso: import-vocab.mjs <carpeta> …");
const out = "public/ui/palabras";
mkdirSync(out, { recursive: true });
const listFile = "content/lists/word-img.json";
const list = existsSync(listFile) ? JSON.parse(readFileSync(listFile, "utf8")) : {};
const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8"));
const byId = new Map(catalog.map((c) => [c.id, c]));
let n = 0;
for (const dir of dirs)
  for (const f of readdirSync(dir).filter((x) => /^lex-.+\.png$/.test(x))) {
    const id = f.slice(0, -4);
    if (!byId.has(id)) throw new Error(`id desconocido: ${id}`);
    await sharp(join(dir, f)).resize({ width: 128 }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(join(out, `${id}.webp`));
    // La misma ilustración para todas las entradas de esa palabra (cada función gramatical) y su ítem curado.
    const term = byId.get(id).term.toLowerCase();
    for (const c of catalog)
      if (c.term.toLowerCase() === term) {
        list[c.id] = id;
        if (c.dupOf) list[c.dupOf] = id;
      }
    n++;
  }
writeFileSync(listFile, JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b))), null, 1) + "\n");
console.log(`vocabulario: ${n} ilustraciones (${Object.keys(list).length} ids en total)`);
