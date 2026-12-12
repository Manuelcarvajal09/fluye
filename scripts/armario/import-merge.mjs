// Integra una tanda PARCIAL de Codex (p. ej. la tanda 6, colección navideña): solo las piezas que trae, en cada mascota
// y pose, sin tocar el resto del vestuario ni la base. A diferencia de import-regen.mjs (que reemplaza la pose entera),
// aquí se fusiona por mascota, pose y pieza:
//  - se borran las capas antiguas de esas piezas (whole-, lower-, top-, front-, fabric-, ink-) y se escriben las nuevas;
//  - sus cajas, pies (feet[pieza]), puntos de pin (badges "<cuerpo>:…") y ajustes con sombrero (inkWithHat) se reemplazan;
//  - feet.base, el ajuste de la pose (fit) y las cajas de los pines compartidos se conservan como están en la app.
// Si la entrega trae los pies a otra altura que la base de la app (la pose feliz de las mascotas originales tiene los
// pies a 853–936 y la tanda 6 los trae a 964, con la misma escala), las imágenes whole se suben esa diferencia y todas
// las cajas de la tanda se corrigen: así todo queda en el marco de la base y combina con las piezas antiguas
// (lentes, flores, pines…), que se midieron sobre ella.
// Corte: las capas lower- y top- de la entrega se recortan de nuevo desde su imagen whole siguiendo la línea de corte
// de la versión anterior de esa pieza (si existía). Las piezas antiguas se cortaron para encajar entre sí; con el corte
// nuevo de Codex, una pijama nueva bajo un gorro antiguo dejaba un hueco blanco en el cuello y el brazo, y un gorro nuevo
// sobre un suéter antiguo cortaba las orejas largas. La capa resultante = su recorte de Codex ∪ lo que la versión
// anterior cubría (por debajo de su borde superior en lower-, por encima de su borde inferior en top-).
// Las imágenes pasan a WebP a la mitad de resolución; las cajas siguen en 1024.
// Después: node scripts/armario/calibrar-piezas.mjs
// Uso: node scripts/armario/import-merge.mjs <carpeta extraída del ZIP>
import sharp from "sharp";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

sharp.cache(false); // en Windows, la caché deja abiertas las capas antiguas y luego no se pueden borrar
const [DIR] = process.argv.slice(2);
if (!DIR) throw new Error("Uso: import-merge.mjs <carpeta>");
const DF = "src/lib/armario-data.json";
const PF = "src/lib/armario-poses.json";
const D = JSON.parse(readFileSync(DF, "utf8"));
const P = JSON.parse(readFileSync(PF, "utf8"));
const M = JSON.parse(readFileSync(join(DIR, "manifest.json"), "utf8"));
const MOODS = ["happy", "cheer", "think", "oops", "wow", "sleep", "encourage", "proud"];
const MAPS = ["lower", "top", "fabric", "front", "ink", "inkPet"];
let n = 0;

/** A WebP a la mitad. Las imágenes whole se suben `d` px (lienzo de 1024) para dejar los pies en los de la base. */
async function webp(from, to, d) {
  const whole = /[\\/]whole-[^\\/]+\.png$/.test(from);
  let img = sharp(from);
  const m = await img.metadata();
  if (whole && (m.width !== 1024 || m.height !== 1024)) throw new Error(`tamaño inesperado ${from}: ${m.width}×${m.height}`);
  if (whole && d) {
    const { data, info } = await sharp(from).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < d * info.width; i++) if (data[i * 4 + 3] > 8) throw new Error(`${from}: subirla ${d} px cortaría el dibujo`);
    img = sharp(await sharp(from).extract({ left: 0, top: d, width: 1024, height: 1024 - d }).extend({ bottom: d, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer());
  }
  await img.resize({ width: Math.max(1, Math.round(m.width / 2)) }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(to);
  n++;
}
const outDir = (pet, mood) => (mood === "happy" ? `public/armario/pets/${pet}` : `public/armario/poses/${pet}/${mood}`);
const W = 1024;
const RECUT = { lower: "below", top: "above" };

/** Alfa de una capa colocada en su caja dentro del lienzo de 1024. */
async function placeAlpha(file, [x, y, w, h]) {
  const a = await sharp(file).resize(w, h, { fit: "fill" }).ensureAlpha().extractChannel(3).raw().toBuffer();
  const out = new Uint8Array(W * W);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < W) out[(y + j) * W + x + i] = a[j * w + i];
  return out;
}
/** Borde de la capa por columna: el primer píxel visible desde arriba (lower) o desde abajo (top); -1 si no hay. */
function edge(alpha, side) {
  const e = new Int16Array(W).fill(-1);
  for (let x = 0; x < W; x++)
    if (side === "below") { for (let y = 0; y < W; y++) if (alpha[y * W + x] > 20) { e[x] = y; break; } }
    else for (let y = W - 1; y >= 0; y--) if (alpha[y * W + x] > 20) { e[x] = y; break; }
  return e;
}
/** Imagen whole de la entrega en RGBA de 1024, subida `d` px. */
async function wholeRaw(file, d) {
  const img = d ? sharp(file).extract({ left: 0, top: d, width: W, height: W - d }).extend({ bottom: d, background: { r: 0, g: 0, b: 0, alpha: 0 } }) : sharp(file);
  return sharp(await img.png().toBuffer()).ensureAlpha().raw().toBuffer();
}
/** Vuelve a cortar una capa: recorte de Codex ∪ zona que cubría la versión anterior. Devuelve la caja nueva. */
async function recut(kind, piece, srcDir, srcBox, oldEdge, whole, to) {
  // Sin capa de Codex (entrega solo con whole-): el corte es solo la zona que cubría la versión anterior.
  const codex = srcDir ? await placeAlpha(join(srcDir, `${kind}-${piece}.png`), srcBox) : new Uint8Array(W * W);
  const rgba = Buffer.alloc(W * W * 4);
  let x0 = W, y0 = W, x1 = -1, y1 = -1;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const e = oldEdge[x];
      const inOld = e >= 0 && (RECUT[kind] === "below" ? y >= e : y <= e);
      const i = y * W + x;
      if (!(codex[i] || inOld) || !whole[i * 4 + 3]) continue;
      whole.copy(rgba, i * 4, i * 4, i * 4 + 4);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  const b = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  await sharp(rgba, { raw: { width: W, height: W, channels: 4 } }).extract({ left: x0, top: y0, width: b[2], height: b[3] })
    .resize({ width: Math.max(1, Math.round(b[2] / 2)) }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(to);
  return b;
}

for (const pet of Object.keys(M.poses)) {
  for (const mood of MOODS) {
    const src = M.poses[pet][mood];
    const dir = join(DIR, "mascotas", pet, mood);
    const t = mood === "happy" ? D.pets[pet] : P[pet]?.[mood];
    if (!src) continue; // tanda parcial: esta pose no se toca
    if (!existsSync(dir)) throw new Error(`Falta ${pet}/${mood} en la entrega`);
    if (!t) throw new Error(`La app no tiene ${pet}/${mood}: esta tanda solo actualiza poses existentes`);
    const X = new Set(src.whole);
    const feet = mood === "happy" ? D.feet[pet] : (t.feet ??= { base: 964 });
    const fb = feet.base ?? 964;
    const feetIn = new Set(src.whole.map((k) => src.feet?.[k] ?? 964));
    if (feetIn.size !== 1) throw new Error(`${pet}/${mood}: la entrega trae pies a distintas alturas`);
    const d = [...feetIn][0] - fb; // cuánto se sube todo para quedar en el marco de la base
    const box = (b) => [b[0], b[1] - d, b[2], b[3]];
    const shift = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, b]) => [k, box(b)]));
    for (const k of X) if (!existsSync(join(dir, `whole-${k}.png`))) throw new Error(`Falta whole-${k} en ${pet}/${mood}`);
    for (const k of Object.keys(src.inkPet ?? {})) if (!existsSync(join(dir, `ink-${k}.png`))) throw new Error(`Falta ink-${k} en ${pet}/${mood}`);

    // Línea de corte de la versión anterior (antes de borrarla).
    const out = outDir(pet, mood);
    const oldEdges = {};
    for (const kind of Object.keys(RECUT))
      for (const k of X) {
        const f = join(out, `${kind}-${k}.webp`);
        if (t[kind]?.[k] && existsSync(f)) oldEdges[`${kind}-${k}`] = edge(await placeAlpha(f, t[kind][k]), RECUT[kind]);
      }
    // Archivos: fuera las capas antiguas de estas piezas, dentro las nuevas.
    for (const f of readdirSync(out)) {
      const m = f.match(/^(whole|lower|top|front|fabric|ink)-(.+)\.webp$/);
      if (m && X.has(m[2])) rmSync(join(out, f));
    }
    const recutBoxes = {};
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".png"))) {
      const m = f.match(/^(lower|top)-(.+)\.png$/);
      const key = m && `${m[1]}-${m[2]}`;
      if (key && oldEdges[key]) {
        const whole = await wholeRaw(join(dir, `whole-${m[2]}.png`), d);
        (recutBoxes[m[1]] ??= {})[m[2]] = await recut(m[1], m[2], dir, box(src[m[1]][m[2]]), oldEdges[key], whole, join(out, `${key}.webp`));
        n++;
      } else await webp(join(dir, f), join(out, f.replace(/\.png$/, ".webp")), d);
    }
    // Capas que la app tenía pero la entrega no trae (solo whole-): se cortan de la nueva imagen con la línea anterior.
    for (const key of Object.keys(oldEdges)) {
      const [kind, ...r] = key.split("-");
      const piece = r.join("-");
      if (recutBoxes[kind]?.[piece]) continue;
      const whole = await wholeRaw(join(dir, `whole-${piece}.png`), d);
      (recutBoxes[kind] ??= {})[piece] = await recut(kind, piece, null, null, oldEdges[key], whole, join(out, `${key}.webp`));
      n++;
    }

    // Datos (todas las cajas de la tanda pasan al marco de la base).
    t.whole = [...t.whole, ...src.whole.filter((k) => !t.whole.includes(k))];
    for (const key of MAPS) {
      if (!src[key] && !t[key]) continue;
      t[key] ??= {};
      for (const k of Object.keys(t[key])) if (X.has(k)) delete t[key][k];
      for (const [k, b] of Object.entries(src[key] ?? {})) if (X.has(k) || !(k in t[key])) t[key][k] = recutBoxes[key]?.[k] ?? box(b); // pines ya medidos en la app: se conservan
    }
    for (const [key, boxes] of Object.entries(recutBoxes)) for (const [k, b] of Object.entries(boxes)) (t[key] ??= {})[k] = b;
    t.badges ??= {};
    for (const k of Object.keys(t.badges)) if (X.has(k.split(":")[0])) delete t.badges[k];
    for (const [k, [cx, cy, size]] of Object.entries(src.badges ?? {})) t.badges[k] = [cx, cy - d, size];
    t.inkWithHat ??= {};
    for (const hat of Object.keys(t.inkWithHat)) {
      if (X.has(hat)) delete t.inkWithHat[hat];
      else for (const k of Object.keys(t.inkWithHat[hat])) if (X.has(k)) delete t.inkWithHat[hat][k];
    }
    for (const [hat, boxes] of Object.entries(src.inkWithHat ?? {})) t.inkWithHat[hat] = { ...(t.inkWithHat[hat] ?? {}), ...shift(boxes) };
    for (const k of X) feet[k] = fb;
    if (d) console.log(`  ${pet}/${mood}: subida ${d} px al marco de la base (pies en ${fb})`);
  }
  console.log(`${pet}: 8 poses`);
}
writeFileSync(DF, JSON.stringify(D));
writeFileSync(PF, JSON.stringify(P));
console.log(`${n} imágenes`);
