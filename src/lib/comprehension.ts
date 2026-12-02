import { CATALOG, getItem } from "./content";

/**
 * «¿Cuánto inglés entiendo?»: qué parte de las palabras de un texto cotidiano ya estudiaste.
 *
 * Estimación con la ley de Zipf: la palabra en el puesto r de frecuencia aparece en proporción a 1/r, así que conocer un
 * conjunto de palabras cubre Σ(1/r) / Σ(1/r hasta N) del texto. Con N = las 12 000 palabras del catálogo da cifras
 * parecidas a los estudios de cobertura léxica (las 100 más usadas ≈ 50 %, las 1 000 ≈ 75 %). Es una guía, no un examen:
 * cuenta palabras (las de cada expresión estudiada también) y no mide la gramática ni el oído.
 */
const N = Math.max(...CATALOG.map((c) => c.rank || 0));
const H = (() => {
  let h = 0;
  for (let r = 1; r <= N; r++) h += 1 / r;
  return h;
})();

/** Puesto de frecuencia de cada palabra suelta (la mejor de sus entradas). */
const RANK = new Map<string, number>();
for (const c of CATALOG) {
  const t = c.term.toLowerCase();
  if (c.rank && !t.includes(" ") && (!RANK.has(t) || c.rank < RANK.get(t)!)) RANK.set(t, c.rank);
}
/** Puestos de las palabras de un ítem: una palabra, o cada palabra de una expresión («calm down» enseña «calm» y «down»). */
const ranksOfId = (id: string) => {
  const term = (getItem(id)?.term ?? CATALOG.find((c) => c.id === id)?.term)?.toLowerCase() ?? "";
  return term
    .replace(/[^a-z' ]+/g, " ")
    .split(" ")
    .map((w) => RANK.get(w))
    .filter((r): r is number => !!r);
};

/** Cobertura (0–1) de un conjunto de puestos de frecuencia. */
export const coverage = (ranks: Iterable<number>) => {
  let s = 0;
  for (const r of new Set(ranks)) if (r >= 1 && r <= N) s += 1 / r;
  return s / H;
};

/** Palabras más frecuentes que aún no estudias (para el «siguiente paso»). */
const BY_RANK = [...RANK.entries()].sort((a, b) => a[1] - b[1]);

export type Comprehension = { pct: number; firm: number; words: number; next: { n: number; pct: number } };

/**
 * statuses: estado de cada ítem con tarjetas (itemStatus); known: ids que dijiste conocer.
 * pct = palabras en estudio o dominadas + declaradas; firm = solo dominadas + declaradas.
 */
export function comprehensionOf(statuses: Map<string, string>, known: string[] = []): Comprehension {
  const all = new Set<number>();
  const firm = new Set<number>();
  for (const [id, st] of statuses) {
    if (st === "suspended") continue;
    for (const r of ranksOfId(id)) {
      all.add(r);
      if (st === "mastered") firm.add(r);
    }
  }
  for (const id of known) {
    for (const r of ranksOfId(id)) {
      all.add(r);
      firm.add(r);
    }
  }
  // Siguiente paso: las 50 palabras más usadas que todavía no estudias.
  const nextRanks: number[] = [];
  for (const [, r] of BY_RANK) {
    if (nextRanks.length >= 50) break;
    if (!all.has(r)) nextRanks.push(r);
  }
  const pct = coverage(all);
  return { pct, firm: coverage(firm), words: all.size, next: { n: nextRanks.length, pct: coverage([...all, ...nextRanks]) } };
}

/** Porcentaje legible (enteros; con una décima por debajo de 10 %). */
export const pctLabel = (x: number) => {
  const v = x * 100;
  return v > 0 && v < 10 ? v.toFixed(1).replace(".", ",") : String(Math.round(v));
};
