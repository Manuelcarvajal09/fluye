// Vocabulario esencial: reglas puras (sin base de datos) para poder probarlas.
// Las palabras salen del catálogo de frecuencia (wordfreq): A1 = las 1.000 más usadas, A2 = las 2.000, etc.

export const WORD_LEVELS = [
  { level: "A1", bands: ["1k"], label: "Las 1,000 más usadas", range: "1–1,000" },
  { level: "A2", bands: ["2k"], label: "Hasta las 2,000", range: "1,001–2,000" },
  { level: "B1", bands: ["3k"], label: "Hasta las 3,000", range: "2,001–3,000" },
  { level: "B2", bands: ["4k", "5k"], label: "Hasta las 5,000", range: "3,001–5,000" },
  { level: "C1", bands: ["6k", "7k", "8k", "9k"], label: "Hasta las 9,000", range: "5,001–9,000" },
  { level: "C2", bands: ["10k", "10k+"], label: "Más de 9,000", range: "9,001+" },
] as const;
export type WordLevel = (typeof WORD_LEVELS)[number]["level"];
export const levelOfBand = (band: string): WordLevel => WORD_LEVELS.find((l) => (l.bands as readonly string[]).includes(band))?.level ?? "C2";

/** Tamaño de cada lote para estudiar y repasar. */
export const BATCH = 25;
export const batchCount = (n: number) => Math.max(1, Math.ceil(n / BATCH));
export const batchSlice = <T>(list: T[], n: number) => list.slice((n - 1) * BATCH, n * BATCH);

/** Regalos por palabras dominadas (estables en la memoria 21 días o más). Los grandes traen también un cofre gratis. */
export const WORD_GIFTS = [
  { n: 50, gems: 20 },
  { n: 100, gems: 40 },
  { n: 200, gems: 60 },
  { n: 300, gems: 80 },
  { n: 500, gems: 120, chest: "semilla" },
  { n: 750, gems: 150 },
  { n: 1000, gems: 200, chest: "brote" },
  { n: 1500, gems: 250 },
  { n: 2000, gems: 300, chest: "brote" },
  { n: 3000, gems: 400, chest: "aurora" },
  { n: 5000, gems: 600, chest: "aurora" },
] as const satisfies readonly { n: number; gems: number; chest?: "semilla" | "brote" | "aurora" }[];
export type WordGift = (typeof WORD_GIFTS)[number];

/** Estado de cada regalo: ya cobrado, listo para cobrar o pendiente (con lo que falta). */
export function giftStates(mastered: number, claimed: Set<number>) {
  return WORD_GIFTS.map((g) => ({ ...g, state: claimed.has(g.n) ? ("claimed" as const) : mastered >= g.n ? ("ready" as const) : ("locked" as const), left: Math.max(0, g.n - mastered) }));
}
/** Próximo hito aún no alcanzado (para la barra de progreso). */
export const nextGift = (mastered: number) => WORD_GIFTS.find((g) => g.n > mastered);
