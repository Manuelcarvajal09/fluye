// Integra las tandas E–J de arte de Codex (docs/ux/CODEX-SIGUIENTE.md, mensaje 2) en public/ui/.
// Pasa los PNG a WebP con el ancho al que se usan (el doble del tamaño en pantalla) y copia los SVG.
// Uso: node scripts/arte/import-ej.mjs <carpeta con E F G H I J extraídas>
import sharp from "sharp";
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const [ROOT] = process.argv.slice(2);
if (!ROOT) throw new Error("Uso: import-ej.mjs <carpeta>");
const PLAN = {
  E: { out: "cofres", w: (f) => (/tienda/.test(f) ? 256 : /destello/.test(f) ? 96 : /haz|legendario/.test(f) ? 512 : 384) },
  F: { out: "mapa", w: (f) => (/completada/.test(f) ? 1500 : 256 * (/separador/.test(f) ? 2 : 1)) },
  G: { out: "ligas", w: (f) => (/ascenso/.test(f) ? 256 : /celebracion/.test(f) ? 720 : 96) },
  H: { out: "temas", w: (f) => (/patron/.test(f) ? 256 : /portada/.test(f) ? 640 : 600) },
  I: { out: "avisos", w: (f) => (/aviso-/.test(f) ? 96 : 720) },
  J: { out: "tienda", w: (f) => (/sin-vidas/.test(f) ? 600 : 192) },
};
let n = 0;
for (const [L, { out, w }] of Object.entries(PLAN)) {
  const dir = join(ROOT, L);
  const dest = join("public/ui", out);
  mkdirSync(dest, { recursive: true });
  for (const f of readdirSync(dir)) {
    if (/hoja-de-contacto/.test(f)) continue;
    if (f.endsWith(".svg")) {
      copyFileSync(join(dir, f), join(dest, f));
      n++;
    } else if (f.endsWith(".png")) {
      const img = sharp(join(dir, f));
      const m = await img.metadata();
      await img.resize({ width: Math.min(m.width, w(f)) }).webp({ quality: /portada|completada/.test(f) ? 80 : 86, alphaQuality: 90, effort: 5 }).toFile(join(dest, f.replace(/\.png$/, ".webp")));
      n++;
    }
  }
}
console.log(`${n} archivos en public/ui/`);
