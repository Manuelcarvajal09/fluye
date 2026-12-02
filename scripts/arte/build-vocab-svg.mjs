// Ilustraciones del vocabulario hechas con código: pasa cada scripts/arte/palabras-svg/<id>.svg a
// public/ui/palabras/<id>.webp (128 px) y lo registra en content/lists/word-img.json, igual que import-vocab.mjs hace
// con las tandas de Codex (la misma ilustración para todas las entradas de esa palabra y su ítem curado).
// Una palabra que ya tiene ilustración de Codex no se pisa, salvo con --forzar.
// Uso: node scripts/arte/build-vocab-svg.mjs [--forzar]   (después de `npm run content`)
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "scripts/arte/palabras-svg";
const out = "public/ui/palabras";
const force = process.argv.includes("--forzar");
mkdirSync(out, { recursive: true });
const listFile = "content/lists/word-img.json";
const list = existsSync(listFile) ? JSON.parse(readFileSync(listFile, "utf8")) : {};
const srcFile = "content/lists/word-img-svg.json"; // ids cuyo dibujo sale de un SVG de esta carpeta
const fromSvg = new Set(existsSync(srcFile) ? JSON.parse(readFileSync(srcFile, "utf8")) : []);
const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8"));
const byId = new Map(catalog.map((c) => [c.id, c]));
const problems = [];
let n = 0;
let skipped = 0;
for (const f of readdirSync(DIR).filter((x) => /^lex-.+\.svg$/.test(x)).sort()) {
  const id = f.slice(0, -4);
  const svg = readFileSync(join(DIR, f), "utf8");
  if (!byId.has(id)) { problems.push(`${id}: id desconocido en el catálogo`); continue; }
  if (!/viewBox="0 0 256 256"/.test(svg)) problems.push(`${id}: el viewBox debe ser 0 0 256 256`);
  if (/<(script|image|foreignObject|text)\b|href=|url\(\s*['"]?(?!#)/i.test(svg)) { problems.push(`${id}: solo se admite SVG estático y autocontenido (sin texto, imágenes ni enlaces)`); continue; }
  // Ya ilustrada por Codex (su id no viene de un SVG): se respeta.
  if (existsSync(join(out, `${id}.webp`)) && !fromSvg.has(id) && !force) { skipped++; continue; }
  const png = await sharp(Buffer.from(svg), { density: 144 }).resize(256, 256).png().toBuffer();
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 256, y0 = 256, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { problems.push(`${id}: el dibujo sale vacío`); continue; }
  if (x0 < 4 || y0 < 4 || x1 > 251 || y1 > 251) problems.push(`${id}: el dibujo toca el borde del lienzo (${x0},${y0})–(${x1},${y1})`);
  await sharp(png).resize({ width: 128 }).webp({ quality: 88, alphaQuality: 92, effort: 5 }).toFile(join(out, `${id}.webp`));
  fromSvg.add(id);
  // Su propio id siempre lleva su dibujo; las demás entradas de esa palabra (otra función gramatical, ítem curado) lo
  // toman solo si no tienen uno propio.
  list[id] = id;
  const term = byId.get(id).term.toLowerCase();
  for (const c of catalog)
    if (c.term.toLowerCase() === term) {
      list[c.id] ??= id;
      if (c.dupOf) list[c.dupOf] ??= id;
    }
  n++;
}
writeFileSync(listFile, JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b))), null, 1) + "\n");
writeFileSync(srcFile, JSON.stringify([...fromSvg].sort(), null, 1) + "\n");
console.log(`vocabulario SVG: ${n} ilustraciones generadas${skipped ? ` · ${skipped} ya ilustradas por Codex (sin tocar)` : ""} · ${Object.keys(list).length} ids en total`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
