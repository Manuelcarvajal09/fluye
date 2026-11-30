// Convierte content/catalog/lemmas.jsonl en src/generated/catalog.json (formato ligero de ítems de la app).
// - No duplica: si un lema ya existe como ítem curado de una sola palabra, la entrada apunta a ese ítem (dupOf).
// - Marca en corchetes la forma usada en cada ejemplo (lema o inflexión) para los ejercicios.
// - Conserva fuente y autor de cada ejemplo de Tatoeba (CC BY 2.0 FR exige atribución).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "content", "catalog", "lemmas.jsonl");
const out = join(root, "src", "generated", "catalog.json");
if (!existsSync(src)) {
  writeFileSync(out, "[]");
  console.log("catálogo: no hay content/catalog/lemmas.jsonl (se omite)");
  process.exit(0);
}
const items = JSON.parse(readFileSync(join(root, "src", "generated", "items.json"), "utf8"));
const curated = new Map(items.filter((i) => !i.term.includes(" ")).map((i) => [i.term.toLowerCase(), i.id]));
const authors = new Map();
const tsv = join(root, "content", "catalog", "tatoeba-attribution.tsv");
if (existsSync(tsv))
  for (const line of readFileSync(tsv, "utf8").split("\n").slice(1)) {
    const [s, , ea, , sa] = line.split("\t");
    if (s) authors.set(s, `${ea}/${sa}`);
  }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bracket = (en, forms) => {
  for (const f of forms.sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b(${esc(f)})\\b`, "i");
    if (re.test(en)) return en.replace(re, "[$1]");
  }
  return null;
};
// Traducciones revisadas a mano (content/catalog/es-revisado.json): se aplican encima de la fuente automática,
// así no se pierden al regenerar lemmas.jsonl. Formato: { "<id>": "<español revisado>" }.
const fixesFile = join(root, "content", "catalog", "es-revisado.json");
const ES_FIX = existsSync(fixesFile) ? JSON.parse(readFileSync(fixesFile, "utf8")) : {};
// Ejemplos revisados: { "<id>": { "<índice>": "<español revisado>" | { en, es } } }. Con { en, es } la frase se sustituye
// por una original de Fluye (cuando la de la fuente usaba la palabra con otra función o no tenía sentido).
const exFixesFile = join(root, "content", "catalog", "ex-revisado.json");
const EX_FIX = existsSync(exFixesFile) ? JSON.parse(readFileSync(exFixesFile, "utf8")) : {};
// Groserías e insultos: la fuente no los marca. Se marcan aquí para que las sesiones y el vocabulario esencial no los
// propongan salvo que la persona active «lenguaje explícito» (las anatómicas o médicas neutras no se marcan).
const VULGAR = new Set(["dumbass", "cum", "fuck", "fucking", "fucked", "fucker", "motherfucker", "shit", "shitty", "bullshit", "bitch", "ass", "asshole", "arse", "dick", "cock", "pussy", "cunt", "bastard", "whore", "slut", "piss", "twat", "prick", "tit", "boob", "porn", "porno", "dildo", "horny", "goddamn", "crap", "blowjob", "jackass", "boner"]);
const OFFENSIVE = new Set(["gypsy", "midget", "sissy", "nigger", "nigga", "fag", "faggot", "retard", "retarded"]);
// Función gramatical mal etiquetada en la fuente (el id se conserva para no perder progreso).
const POS_FIX = { "lex-admirable-noun": "adj", "lex-outburst-verb": "noun" };
const BAND_FREQ = { "1k": 5, "2k": 5, "3k": 4, "4k": 4, "5k": 3, "6k": 3, "7k": 2, "8k": 2, "9k": 2, "10k": 1, "10k+": 1 };
const rows = readFileSync(src, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
let dups = 0;
const outRows = rows.map((r) => {
  const forms = [r.lemma, ...(r.forms ?? [])];
  // Ejemplos de la fuente más los que agrega la revisión (índices nuevos con { en, es } para entradas sin ejemplos).
  const fixes = EX_FIX[r.id] ?? {};
  const total = Math.max((r.ex ?? []).length, ...Object.keys(fixes).map((n) => Number(n) + 1));
  const ex = Array.from({ length: total }, (_, n) => (r.ex ?? [])[n] ?? { en: "", es: "" })
    .map((e, n) => {
      const fix = fixes[n];
      if (fix && typeof fix === "object") return { en: bracket(fix.en, forms), es: fix.es, src: "fluye", by: undefined };
      if (!e.en) return { en: null, es: "" };
      return { en: bracket(e.en, forms), es: fix ?? e.es, src: e.src, by: authors.get(e.src) };
    })
    .filter((e) => e.en);
  const dupOf = curated.get(r.lemma.toLowerCase());
  if (dupOf) dups++;
  return {
    id: r.id,
    type: "vocab",
    term: r.lemma,
    pos: POS_FIX[r.id] ?? r.pos,
    ipa: r.ipa_us ?? r.ipa ?? undefined,
    ipaCa: r.ipa_ca ?? undefined,
    level: r.level_est,
    topic: "daily",
    freq: BAND_FREQ[r.band] ?? 1,
    es: ES_FIX[r.id] ?? r.es ?? "",
    def: (r.sense_en ?? "").slice(0, 140),
    ex,
    areas: ["conversacion"],
    tags: ["catalog"],
    band: r.band,
    rank: r.rank,
    register: OFFENSIVE.has(r.lemma.toLowerCase()) ? "offensive" : VULGAR.has(r.lemma.toLowerCase()) ? "vulgar" : r.register && r.register !== "neutral" ? r.register : undefined,
    explicit: VULGAR.has(r.lemma.toLowerCase()) || OFFENSIVE.has(r.lemma.toLowerCase()) || undefined,
    variants: r.variants,
    status: (ES_FIX[r.id] ?? r.es) && ex.length ? "complete" : "pending",
    review: ES_FIX[r.id] ? "revisado" : (r.review ?? "auto"),
    dupOf,
  };
});
writeFileSync(out, JSON.stringify(outRows));
const complete = outRows.filter((r) => r.status === "complete").length;
console.log(`catálogo: ${Object.keys(ES_FIX).length} traducciones y ${Object.values(EX_FIX).reduce((a, x) => a + Object.keys(x).length, 0)} ejemplos revisados aplicados`);
console.log(`catálogo: ${outRows.length} entradas · ${new Set(outRows.map((r) => r.term)).size} lemas · ${complete} completas · ${dups} enlazadas a ítems existentes`);
