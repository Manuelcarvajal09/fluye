// Hoja de contacto de las ilustraciones SVG del vocabulario (scripts/arte/palabras-svg/<id>.svg), para revisarlas a ojo:
// cada dibujo a 128 px y a 40 px, sobre fondo claro (arriba) y oscuro (abajo).
// Uso: node scripts/arte/vocab-svg-sheet.mjs <salida.png> [ids separados por comas | lista.json con [{ id }]]
import sharp from "sharp";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const DIR = process.env.SVG_DIR ?? "scripts/arte/palabras-svg"; // SVG_DIR=scripts/arte/iconos-svg para los iconos de interfaz
const [out, pick] = process.argv.slice(2);
if (!out) throw new Error("Uso: vocab-svg-sheet.mjs <salida.png> [ids|lista.json]");
let ids = readdirSync(DIR).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort();
if (pick) {
  const want = existsSync(pick) ? JSON.parse(readFileSync(pick, "utf8")).map((x) => x.id) : pick.split(",");
  ids = want.filter((id) => ids.includes(id));
}
if (!ids.length) throw new Error("No hay SVG que mostrar");
const COLS = Math.min(10, ids.length);
const CELL = 150;
const ROW = CELL + 22;
const rows = Math.ceil(ids.length / COLS);
const esc = (s) => s.replace(/[<&>]/g, "");
const sheet = async (bg, fg) => {
  const ins = [];
  for (const [i, id] of ids.entries()) {
    const x = (i % COLS) * CELL;
    const y = Math.floor(i / COLS) * ROW;
    const svg = readFileSync(join(DIR, `${id}.svg`));
    ins.push({ input: await sharp(svg).resize(128, 128).png().toBuffer(), left: x + 4, top: y + 6 });
    ins.push({ input: await sharp(svg).resize(40, 40).png().toBuffer(), left: x + 108, top: y + 98 });
    const label = esc(id.replace(/^lex-/, "").replace(/-(noun|verb|adj|adv|num|prep|pron|det|intj)$/, ""));
    ins.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="20"><text x="${CELL / 2}" y="14" font-family="Arial" font-size="12" font-weight="700" text-anchor="middle" fill="${fg}">${label}</text></svg>`), left: x, top: y + 142 });
  }
  return sharp({ create: { width: COLS * CELL, height: rows * ROW, channels: 4, background: bg } }).composite(ins).png().toBuffer();
};
const a = await sheet("#fffaf0", "#192337");
const b = await sheet("#192337", "#f4f7fb");
const h = rows * ROW;
await sharp({ create: { width: COLS * CELL, height: h * 2, channels: 4, background: "#ffffff" } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 0, top: h }]).png().toFile(out);
console.log(`${ids.length} ilustraciones → ${out}`);
