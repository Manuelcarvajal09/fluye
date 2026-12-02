// Iconos de interfaz hechos con código: pasa cada scripts/arte/iconos-svg/<id>.svg a public/ui/iconos/<id>.webp (144 px)
// y deja la lista en content/lists/ui-icons.json, para que la app use el dibujo solo si existe.
// Uso: node scripts/arte/build-ui-icons.mjs
import sharp from "sharp";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "scripts/arte/iconos-svg";
const out = "public/ui/iconos";
mkdirSync(out, { recursive: true });
const ids = [];
const problems = [];
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".svg")).sort()) {
  const id = f.slice(0, -4);
  const svg = readFileSync(join(DIR, f), "utf8");
  if (!/^[a-z0-9-]+$/.test(id)) { problems.push(`${id}: nombre no válido`); continue; }
  if (!/viewBox="0 0 256 256"/.test(svg)) problems.push(`${id}: el viewBox debe ser 0 0 256 256`);
  if (/<(script|image|foreignObject|text)\b|href=|url\(\s*['"]?(?!#)/i.test(svg)) { problems.push(`${id}: solo se admite SVG estático y autocontenido`); continue; }
  await sharp(Buffer.from(svg), { density: 144 }).resize(144, 144).webp({ quality: 90, alphaQuality: 94, effort: 5 }).toFile(join(out, `${id}.webp`));
  ids.push(id);
}
writeFileSync("content/lists/ui-icons.json", JSON.stringify(ids, null, 1) + "\n");
console.log(`iconos de interfaz: ${ids.length}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
