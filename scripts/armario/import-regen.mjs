// Integra una tanda de regeneración de Codex (docs/ux/CODEX-FASE3-REGENERACION.md): mascotas redibujadas con cada
// pieza puesta, en las ocho poses. A diferencia de import-fase3, REEMPLAZA los datos de cada pose de la mascota
// (no mezcla con la entrega anterior, que traía prendas pegadas) e incluye las capas propias de cara y cabello
// (`ink-<pieza>` con su caja `inkPet`). Las imágenes pasan a WebP a la mitad de resolución; las cajas siguen en 1024.
// Después: node scripts/armario/calibrar-piezas.mjs
// Uso: node scripts/armario/import-regen.mjs <carpeta extraída del ZIP>
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [DIR] = process.argv.slice(2);
if (!DIR) throw new Error("Uso: import-regen.mjs <carpeta>");
const DF = "src/lib/armario-data.json";
const PF = "src/lib/armario-poses.json";
const D = JSON.parse(readFileSync(DF, "utf8"));
const P = JSON.parse(readFileSync(PF, "utf8"));
const M = JSON.parse(readFileSync(join(DIR, "manifest.json"), "utf8"));
const MOODS = ["happy", "cheer", "think", "oops", "wow", "sleep", "encourage", "proud"];
const KEYS = ["whole", "lower", "top", "fabric", "front", "ink", "inkPet", "badges", "inkWithHat"];
let n = 0;

async function webp(from, to) {
  mkdirSync(join(to, ".."), { recursive: true });
  const img = sharp(from);
  const m = await img.metadata();
  if (m.width !== 1024 && !/^(ink|front|fabric|top|lower)-/.test(from.split(/[\/]/).pop())) console.warn("tamaño inesperado", from, m.width, m.height);
  await img.resize({ width: Math.max(1, Math.round(m.width / 2)) }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(to);
  n++;
}
const outDir = (pet, mood) => (mood === "happy" ? `public/armario/pets/${pet}` : `public/armario/poses/${pet}/${mood}`);
const pick = (src) => Object.fromEntries(KEYS.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));

for (const pet of Object.keys(M.poses)) {
  for (const mood of MOODS) {
    const src = M.poses[pet][mood];
    const dir = join(DIR, "mascotas", pet, mood);
    if (!src || !existsSync(dir)) throw new Error(`Falta ${pet}/${mood}`);
    const out = outDir(pet, mood);
    // Se vacía la carpeta de la pose (salvo la base) para no dejar capas pegadas de la entrega anterior.
    if (existsSync(out)) for (const f of readdirSync(out)) if (f !== "base.webp") rmSync(join(out, f));
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".png"))) await webp(join(dir, f), join(out, f.replace(/\.png$/, ".webp")));
    for (const k of src.whole) if (!existsSync(join(dir, `whole-${k}.png`))) throw new Error(`Falta whole-${k} en ${pet}/${mood}`);
    for (const k of Object.keys(src.inkPet ?? {})) if (!existsSync(join(dir, `ink-${k}.png`))) throw new Error(`Falta ink-${k} en ${pet}/${mood}`);
    if (mood === "happy") {
      D.pets[pet] = pick(src);
      D.feet[pet] = src.feet ?? D.feet[pet];
      if (src.fit) (D.fit ??= {})[pet] = src.fit;
    } else {
      P[pet] ??= {};
      P[pet][mood] = { ...pick(src), feet: src.feet, fit: src.fit ?? P[pet][mood]?.fit ?? { s: 1, dx: 0, dy: 0 } };
    }
  }
  // La escala por pieza se recalcula con calibrar-piezas.mjs.
  if (D.pieceFit) delete D.pieceFit[pet];
  for (const mood of MOODS.slice(1)) if (P[pet]?.[mood]) delete P[pet][mood].pieceFit;
  console.log(`${pet}: 8 poses`);
}
writeFileSync(DF, JSON.stringify(D));
writeFileSync(PF, JSON.stringify(P));
console.log(`${n} imágenes`);
