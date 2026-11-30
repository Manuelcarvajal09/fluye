import "server-only";
import { and, eq, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { CATALOG, type CatalogEntry } from "./content";
import { itemStatus } from "./stats";
import { awardGems } from "./rewards";
import { openChest } from "./economy";
import type { Profile } from "./user";
import { BATCH, WORD_GIFTS, WORD_LEVELS, batchSlice, giftStates, levelOfBand, type WordLevel } from "./words-rules";
import art from "../../content/lists/word-art.json";
import { imgOf } from "./word-art";

const ART = art as Record<string, string>;
export type Word = { id: string; studyId: string; term: string; es: string; ipa?: string; pos: string; rank: number; level: WordLevel; art?: string; img?: string; ex?: { en: string; es: string } };

/**
 * Lista de vocabulario esencial por frecuencia, una tarjeta por palabra: el catálogo guarda una entrada por palabra y
 * función («in» preposición, adverbio…); aquí se unen y se muestran todos sus significados. Se estudia la entrada más
 * frecuente (las duplicadas de un ítem curado se estudian con ese ítem).
 */
/** Temas delicados: útiles (p. ej. para una denuncia) y siguen en el catálogo, pero no en la cuadrícula de vocabulario. */
const SENSITIVE = new Set(["rape", "rapist", "suicide", "orgasm", "masturbate", "intercourse", "pedophile", "threesome"]);
/** Con varias funciones de una misma palabra, primero la más útil al aprender («in»: preposición antes que adverbio). */
const POS_ORDER = ["prep", "det", "pron", "conj", "aux", "verb", "noun", "adj", "adv", "interj", "num", "other"];
const WORDS: Word[] = (() => {
  // Sin groserías ni insultos: el vocabulario esencial es para todos (siguen en el catálogo y en «Inglés real»).
  const sorted = (CATALOG as CatalogEntry[]).filter((c) => c.status === "complete" && !c.explicit && c.register !== "vulgar" && c.register !== "offensive" && !SENSITIVE.has(c.term.toLowerCase())).sort((a, b) => a.rank - b.rank || POS_ORDER.indexOf(a.pos) - POS_ORDER.indexOf(b.pos));
  const byTerm = new Map<string, { first: CatalogEntry; es: string[]; art?: string; img?: string }>();
  for (const c of sorted) {
    const k = c.term.toLowerCase();
    const g = byTerm.get(k) ?? { first: c, es: [] as string[], art: undefined as string | undefined, img: undefined as string | undefined };
    // Se omiten los sentidos marcados como raros: la tarjeta muestra lo que más se usa.
    for (const m of c.es.split(/[,;]\s*/)) if (m && !/uso raro/.test(m) && !g.es.includes(m) && g.es.length < 4) g.es.push(m);
    g.art ??= ART[c.id] ?? ART[c.dupOf ?? ""];
    g.img ??= imgOf(c.id) ?? imgOf(c.dupOf ?? "");
    byTerm.set(k, g);
  }
  return [...byTerm.values()].map(({ first: c, es, art: a, img: im }, i) => ({
    id: c.id,
    studyId: c.dupOf ?? c.id,
    term: c.term,
    es: es.join(", "),
    ipa: c.ipa,
    pos: c.pos,
    rank: i + 1,
    level: levelOfBand(c.band),
    art: a,
    img: im,
    // Los ejemplos del catálogo marcan la palabra con [ ]: en la tarjeta se muestran sin corchetes.
    ex: c.ex?.[0] ? { en: c.ex[0].en.replace(/[[\]]/g, ""), es: c.ex[0].es } : undefined,
  }));
})();
const byLevel = new Map<WordLevel, Word[]>(WORD_LEVELS.map((l) => [l.level, WORDS.filter((w) => w.level === l.level)]));
export const wordsOf = (level: WordLevel) => byLevel.get(level) ?? [];

export type WordState = "new" | "learning" | "mastered";

/** Progreso de vocabulario: estado de cada palabra, totales por nivel y regalos. */
export async function wordProgress(profile: Profile) {
  const [status, ledger] = await Promise.all([
    itemStatus(profile.userId),
    db().select({ key: schema.gemLedger.key }).from(schema.gemLedger).where(and(eq(schema.gemLedger.userId, profile.userId), like(schema.gemLedger.key, "words:%"))),
  ]);
  const stateOf = (w: Word): WordState => {
    const s = status.get(w.studyId);
    return s === "mastered" ? "mastered" : s ? "learning" : "new";
  };
  const levels = WORD_LEVELS.map((l) => {
    const list = wordsOf(l.level);
    let mastered = 0;
    let learning = 0;
    for (const w of list) {
      const s = stateOf(w);
      if (s === "mastered") mastered++;
      else if (s === "learning") learning++;
    }
    return { ...l, total: list.length, mastered, learning };
  });
  const mastered = levels.reduce((a, l) => a + l.mastered, 0);
  const learning = levels.reduce((a, l) => a + l.learning, 0);
  const claimed = new Set(ledger.map((r) => Number(r.key.split(":")[1])));
  return { levels, mastered, learning, gifts: giftStates(mastered, claimed), stateOf };
}

/** Ids de un lote («A1-3») para estudiarlo en una sesión; la sesión ya descarta lo que está en tus tarjetas. */
export function batchIds(code: string): string[] | null {
  const m = /^(A1|A2|B1|B2|C1|C2)-(\d{1,3})$/.exec(code);
  if (!m) return null;
  return [...new Set(batchSlice(wordsOf(m[1] as WordLevel), Number(m[2])).map((w) => w.studyId))].slice(0, BATCH);
}

/** Ids de todas las palabras del vocabulario esencial (para el filtro «solo palabras» del Repaso). */
export const WORD_STUDY_IDS = new Set(WORDS.map((w) => w.studyId));
/** Las del vocabulario que se estudian con un ítem curado (no empiezan por «lex-»). */
export const WORD_CURATED_IDS = [...new Set(WORDS.filter((w) => !w.studyId.startsWith("lex-")).map((w) => w.studyId))];

/** Cobra un regalo de palabras dominadas (idempotente: gemas por clave y cofre gratis con su propia clave). */
export async function claimWordGift(profile: Profile, n: number) {
  const g = WORD_GIFTS.find((x) => x.n === n);
  if (!g) return { ok: false as const, error: "Ese regalo no existe." };
  const p = await wordProgress(profile);
  if (p.mastered < n) return { ok: false as const, error: `Te faltan ${n - p.mastered} palabras dominadas.` };
  const paid = await awardGems(profile.userId, `words:${n}`, g.gems, `${n} palabras dominadas`);
  if (!paid) return { ok: false as const, error: "Ya cobraste este regalo." };
  if ("chest" in g && g.chest) {
    const chest = await openChest(profile, g.chest, "", { key: `words-chest:${n}`, reason: `Cofre por ${n} palabras dominadas` });
    return { ok: true as const, gems: g.gems, chest: g.chest, result: chest };
  }
  return { ok: true as const, gems: g.gems };
}
