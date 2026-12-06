import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Item } from "./types";
import { getItem } from "./content";

/** Las tarjetas propias llevan este prefijo en cards.item_id; así nunca chocan con el contenido curado. */
export const MY = "my-";
export const isMine = (id: string) => id.startsWith(MY);

type Row = typeof schema.userCards.$inferSelect;

/**
 * Convierte una tarjeta propia en un ítem para el Repaso. Si el ejemplo contiene el frente, lo marca con [corchetes]
 * (como el contenido curado, para resaltarlo); si no hay ejemplo, la propia expresión hace de ejemplo.
 */
export function toItem(r: Row): Item {
  const front = r.front.replace(/[[\]]/g, "");
  let en = `[${front}]`;
  if (r.example.trim()) {
    const clean = r.example.replace(/[[\]]/g, "");
    // Sin regex: el frente puede empezar o terminar en signo («What's up?»).
    const i = clean.toLowerCase().indexOf(front.toLowerCase());
    en = i >= 0 ? `${clean.slice(0, i)}[${clean.slice(i, i + front.length)}]${clean.slice(i + front.length)}` : `${clean} ([${front}])`;
  }
  return { id: r.id, type: "custom", term: front, level: "B1", topic: "daily", freq: 3, es: r.back, def: r.back, note: r.note || undefined, ex: [{ en, es: r.exampleEs || r.back }], areas: [] };
}

export async function myCards(userId: string, ids?: string[]) {
  if (ids && !ids.length) return [];
  return db()
    .select()
    .from(schema.userCards)
    .where(and(eq(schema.userCards.userId, userId), ...(ids ? [inArray(schema.userCards.id, ids)] : [])));
}

/** Ítem de una tarjeta propia de esta persona (o undefined si no es suya o no existe). */
export async function myItem(userId: string, id: string) {
  if (!isMine(id)) return undefined;
  const [r] = await myCards(userId, [id]);
  return r ? toItem(r) : undefined;
}

/** Minúsculas y sin acentos: «cafe» encuentra «café». */
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[[\]]/g, "");

/** ¿El ítem coincide con la búsqueda? Busca en la expresión, la traducción, la definición y los ejemplos. 2 = empieza igual, 1 = contiene, 0 = no. */
export function matchScore(it: Item, q: string) {
  if (!q) return 1;
  const t = fold(it.term);
  if (t.startsWith(q)) return 2;
  const hay = [t, fold(it.es), fold(it.def ?? ""), ...it.ex.map((x) => fold(x.en) + " " + fold(x.es))].join(" \n ");
  return hay.includes(q) ? 1 : 0;
}

/** Ids de tus tarjetas (curadas y propias) que coinciden con la búsqueda. */
export async function searchMine(userId: string, q: string) {
  const f = fold(q.trim());
  const rows = await db().selectDistinct({ id: schema.cards.itemId }).from(schema.cards).where(eq(schema.cards.userId, userId));
  const own = new Map((await myCards(userId)).map((r) => [r.id, r]));
  const out: { item: Item; score: number }[] = [];
  for (const { id } of rows) {
    const r = own.get(id);
    const it = getItem(id) ?? (r && toItem(r));
    if (!it) continue;
    const score = matchScore(it, f);
    if (score) out.push({ item: it, score });
  }
  return { hits: out, own };
}
