// Comparación tolerante de respuestas escritas y de lo que reconoce el micrófono.

export const normalize = (s: string) =>
  s
    // Apóstrofos de cualquier teclado (el español escribe «don´t»; el iPhone, «don’t»; otros, «don`t» o «donʼt»).
    .replace(/[’‘´`ʼ′]/g, "'")
    .replace(/&/g, " and ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Distancia de edición en la que dos letras vecinas cambiadas de lugar («teh», «freind») cuentan como un solo error. */
export function levenshtein(a: string, b: string) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
    }
  return D[a.length][b.length];
}

/** exact = igual (o equivalente); close = casi (cuenta como acierto, con la corrección a la vista); wrong. */
export function checkTyped(input: string, expected: string): "exact" | "close" | "wrong" {
  return gradeAnswer(input, expected).result;
}

/**
 * «'s» puede ser «is» o «has» («he's been» = he has been) y «'d», «would» o «had»: se guardan como una ficha doble
 * que acepta cualquiera de las dos formas completas.
 */
const IS_HAS = "is|has";
const WOULD_HAD = "would|had";
/** Contracciones estándar: equivalen a la forma completa sin ninguna observación. */
const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are", "it's": `it ${IS_HAS}`, "that's": `that ${IS_HAS}`, "what's": `what ${IS_HAS}`,
  "he's": `he ${IS_HAS}`, "she's": `she ${IS_HAS}`, "there's": `there ${IS_HAS}`, "here's": "here is", "who's": `who ${IS_HAS}`, "where's": `where ${IS_HAS}`,
  "how's": `how ${IS_HAS}`, "when's": `when ${IS_HAS}`, "why's": "why is", "everyone's": `everyone ${IS_HAS}`, "nobody's": `nobody ${IS_HAS}`,
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not", "isn't": "is not",
  "aren't": "are not", "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not",
  "couldn't": "could not", "wouldn't": "would not", "shouldn't": "should not", "mustn't": "must not",
  "i'll": "i will", "you'll": "you will", "he'll": "he will", "she'll": "she will", "we'll": "we will", "they'll": "they will", "it'll": "it will",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have",
  "i'd": `i ${WOULD_HAD}`, "you'd": `you ${WOULD_HAD}`, "we'd": `we ${WOULD_HAD}`, "they'd": `they ${WOULD_HAD}`, "he'd": `he ${WOULD_HAD}`, "she'd": `she ${WOULD_HAD}`, "it'd": `it ${WOULD_HAD}`, "who'd": `who ${WOULD_HAD}`,
  "there'll": "there will", "that'll": "that will", "who'll": "who will",
  "should've": "should have", "could've": "could have", "would've": "would have", "might've": "might have", "must've": "must have",
  "let's": "let us", "y'all": "you all", "ain't": "is not", "ma'am": "madam", "o'clock": "oclock",
};
/**
 * Se entienden y se aceptan, pero no son la forma escrita correcta: la respuesta cuenta y se muestra cómo se escribe.
 * Contracciones sin apóstrofo (solo las que no son otra palabra: «ill», «its», «were», «hed» no) e inglés hablado.
 */
const INFORMAL: Record<string, string> = {
  im: "i am", youre: "you are", theyre: "they are", thats: "that is", whats: "what is", theres: "there is", wheres: "where is",
  dont: "do not", doesnt: "does not", didnt: "did not", cant: "can not", isnt: "is not", arent: "are not", wasnt: "was not", werent: "were not",
  havent: "have not", hasnt: "has not", couldnt: "could not", wouldnt: "would not", shouldnt: "should not", ive: "i have", youve: "you have",
  youll: "you will", theyll: "they will", id: `i ${WOULD_HAD}`, lets: "let us",
  hes: `he ${IS_HAS}`, shes: `she ${IS_HAS}`, whos: `who ${IS_HAS}`, heres: "here is", hows: `how ${IS_HAS}`, wont: "will not", itll: "it will", weve: "we have",
  theyve: "they have", youd: `you ${WOULD_HAD}`, theyd: `they ${WOULD_HAD}`, hadnt: "had not", mustnt: "must not", shouldve: "should have", couldve: "could have",
  wouldve: "would have", aint: "is not", yall: "you all",
  gonna: "going to", wanna: "want to", gotta: "got to", gimme: "give me", lemme: "let me", kinda: "kind of", sorta: "sort of", dunno: "do not know",
  ya: "you", u: "you", ur: "your", r: "are", pls: "please", plz: "please", thx: "thanks", cuz: "because", coz: "because",
};
/** Palabras «de apoyo»: si sobra o falta una en una frase larga, se acepta como casi (con la corrección a la vista). */
const FUNCTION = new Set(["a", "an", "the", "i", "in", "am", "is", "are", "was", "were", "be", "to", "of", "in", "on", "at", "for", "do", "does", "it", "my", "your", "and", "that", "so"]);
const ARTICLES = new Set(["a", "an", "the"]);
/** Nunca se pasa por alto: cambia el sentido de la frase. */
const NEGATION = new Set(["not", "no", "never", "nothing", "nobody", "none"]);

/**
 * ¿`got` es un desliz de dedo de `want`? Una letra de más, de menos o cambiada («youu», «yuo»→no: son dos cambios) en
 * palabras de 3 letras o más; dos en las de 7 o más. Las negaciones no tienen margen.
 */
export function isTypo(want: string, got: string) {
  if (want === got) return true;
  if (NEGATION.has(want) || NEGATION.has(got)) return false;
  const short = Math.min(want.length, got.length);
  // Palabras de 1–2 letras: solo una letra que sobra o falta («upp» por «up», «yu» por «you»), nunca una letra cambiada
  // («is»/«as» son palabras distintas) ni una sola letra suelta.
  if (short < 3) {
    if (FUNCTION.has(want) && FUNCTION.has(got) && want !== "a" && got !== "a" && levenshtein(want, got) <= 1) return true; // «in» por «i», «on» por «in»
    return short >= 2 && Math.abs(want.length - got.length) === 1 && levenshtein(want, got) === 1;
  }
  return levenshtein(want, got) <= (Math.max(want.length, got.length) >= 7 ? 2 : 1);
}

/** Ortografía británica y canadiense = estadounidense (colour, centre, realise, travelled, grey…): ninguna es un error. */
const SPELLING: [RegExp, string][] = [
  [/^(col|fav|flav|hon|hum|lab|neighb|behavi|harb|rum|vap|arm|glam|savi|odo|clam|rig|vig|endeav)our(s|ed|ing|ite|ites|able|ful|hood|ly)?$/, "$1or$2"],
  [/^(cent|theat|met|lit|fib|kilomet|centimet|millimet)re(s|d)?$/, "$1er$2"],
  [/^(real|organ|recogn|apolog|memor|critic|summar|priorit|minim|maxim|special|categor|custom|util|personal|final|author|emphas|stabil|optim|modern|visual|social|familiar|standard|symbol|sympath|fantas)is(e|ed|es|ing|ation|ations|er|ers)$/, "$1iz$2"],
  [/^(anal|paral)ys(e|ed|es|ing)$/, "$1yz$2"],
  [/^(travel|cancel|label|model|fuel|counsel|level|signal|dial|total|marvel)l(ed|ing|er|ers)$/, "$1$2"],
  [/^(lic|def|off|pret)ence(s)?$/, "$1ense$2"],
];
const SPELLING_WORDS: Record<string, string> = { grey: "gray", greys: "grays", programme: "program", programmes: "programs", cheque: "check", cheques: "checks", jewellery: "jewelry", mum: "mom", tyre: "tire", tyres: "tires", aeroplane: "airplane", practise: "practice", practised: "practiced", practising: "practicing", enrol: "enroll", enrolment: "enrollment", fulfil: "fulfill", ok: "okay", okey: "okay" };
const american = (w: string) => SPELLING_WORDS[w] ?? SPELLING.reduce((x, [re, to]) => (re.test(x) ? x.replace(re, to) : x), w);

/** Números escritos con letra = con cifras («thirty» = «30», «twenty five» = «25»). */
const UNITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const NUM: Record<string, number> = Object.fromEntries([...UNITS.map((w, i) => [w, i] as const), ...TENS.flatMap((w, i) => (w ? [[w, i * 10] as const] : []))]);
function digits(ws: string[]) {
  const out: string[] = [];
  for (let i = 0; i < ws.length; i++) {
    const n = NUM[ws[i]];
    // «one» suele ser pronombre («the one», «one day»): solo se cambia a cifra junto a otra cifra.
    if (n === undefined || (n === 1 && NUM[ws[i + 1]] === undefined && !/^\d/.test(ws[i + 1] ?? ""))) {
      out.push(ws[i]);
      continue;
    }
    const next = NUM[ws[i + 1]];
    if (n >= 20 && n % 10 === 0 && next !== undefined && next > 0 && next < 10) (out.push(String(n + next)), i++);
    else out.push(String(n));
  }
  return out;
}

export const words = (s: string) =>
  digits(
    normalize(s)
      .split(" ")
      .flatMap((w) => (CONTRACTIONS[w] ?? INFORMAL[w] ?? american(w)).split(" "))
      .filter(Boolean),
  );

/** ¿Dos palabras ya normalizadas son la misma? «is|has» acepta «is», «has» o la misma contracción. */
const same = (a: string, b: string) => a === b || (a.includes("|") && a.split("|").includes(b)) || (b.includes("|") && b.split("|").includes(a));
/** Misma palabra o un desliz de dedo, con las fichas dobles («is|has») probadas por cada forma. */
export const matchWord = (want: string, got: string) => same(want, got) || want.split("|").some((w) => got.split("|").some((g) => isTypo(w, g)));
/** Para mostrar una palabra al alumno: de «is|has» se enseña la primera forma. */
export const shown = (w = "") => w.split("|")[0];

/** ¿La respuesta usó formas habladas o sin apóstrofo? (se acepta, pero conviene ver cómo se escribe). */
const usedInformal = (s: string) => normalize(s).split(" ").some((w) => w in INFORMAL);

/**
 * Coincidencia por palabras entre la frase objetivo y la transcripción del reconocedor.
 * Ojo: mide si el reconocedor entendió las palabras, NO la calidad fonética.
 */
export function wordMatch(target: string, heard: string) {
  const t = words(target);
  const h = words(heard);
  const pool = [...h];
  const marks = t.map((w) => {
    const i = pool.findIndex((x) => matchWord(w, x));
    if (i >= 0) pool.splice(i, 1);
    return { word: shown(w), ok: i >= 0 };
  });
  const ratio = t.length ? marks.filter((m) => m.ok).length / t.length : 0;
  return { marks, ratio };
}

export type WordOp = { op: "ok" | "missing" | "extra" | "sub" | "near"; want?: string; got?: string };

/**
 * Palabras compuestas escritas juntas o separadas («followup» / «follow-up», «every one» / «everyone»): se ajusta la
 * respuesta a la forma de la frase objetivo para que no cuente como dos errores.
 */
function joinSplit(t: string[], h: string[]) {
  const out: string[] = [];
  for (let k = 0; k < h.length; k++) {
    const w = h[k];
    const pair = t.findIndex((x, a) => a + 1 < t.length && x + t[a + 1] === w);
    if (pair >= 0 && !t.includes(w)) {
      out.push(t[pair], t[pair + 1]);
      continue;
    }
    if (k + 1 < h.length && !t.includes(w) && t.includes(w + h[k + 1])) {
      out.push(w + h[k + 1]);
      k++;
      continue;
    }
    out.push(w);
  }
  return out;
}

/**
 * Alineación palabra por palabra (distancia de edición sobre palabras, con contracciones expandidas).
 * "near" = la palabra se parece mucho (error de una letra); "sub" = otra palabra; "missing"/"extra" = omitida/añadida.
 */
export function alignWords(target: string, heard: string): WordOp[] {
  const t = words(target);
  const h = joinSplit(t, words(heard));
  // Error de dedo: una letra en palabras cortas, dos en las largas («goin» → going, «recieve» → receive).
  const near = (a: string, b: string) => matchWord(a, b);
  const n = t.length, m = h.length;
  const D: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const c = same(t[i - 1], h[j - 1]) ? 0 : near(t[i - 1], h[j - 1]) ? 0.4 : 1;
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c);
    }
  const ops: WordOp[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const c = same(t[i - 1], h[j - 1]) ? 0 : near(t[i - 1], h[j - 1]) ? 0.4 : 1;
      if (Math.abs(D[i][j] - (D[i - 1][j - 1] + c)) < 1e-9) {
        ops.push({ op: c === 0 ? "ok" : c < 1 ? "near" : "sub", want: shown(t[i - 1]), got: h[j - 1] });
        i--, j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + 1)) < 1e-9) {
      ops.push({ op: "missing", want: shown(t[i - 1]) });
      i--;
    } else {
      ops.push({ op: "extra", got: h[j - 1] });
      j--;
    }
  }
  return ops.reverse();
}

export type Graded = { result: "exact" | "close" | "wrong"; ops: WordOp[]; note?: string };

/**
 * Calificación de una respuesta escrita (expresión o frase completa), con margen de error razonable:
 * - exacta: igual, o equivalente con contracciones («I'm» = «I am»). Con formas habladas o sin apóstrofo («im gonna»)
 *   también cuenta como exacta, con una nota de cómo se escribe.
 * - casi (acierto, con la corrección a la vista): errores de dedo (≈1 por cada 4 palabras) y, en frases de 4 palabras
 *   o más, una palabra de apoyo de más o de menos («in going to» → «I'm going to»).
 * - incorrecta: otra palabra con contenido, o cualquier cambio en una negación («not», «never»…).
 */
export function gradeAnswer(input: string, target: string): Graded {
  const ops = alignWords(target, input);
  if (!normalize(input)) return { result: "wrong", ops };
  const n = Math.max(1, words(target).length);
  const key = (o: WordOp) => (o.op === "extra" ? o.got : o.want) ?? "";
  const hard = ops.filter((o) => o.op === "missing" || o.op === "extra" || o.op === "sub");
  const soft = ops.filter((o) => o.op === "near").length;
  const negated = hard.some((o) => NEGATION.has(o.want ?? "") || NEGATION.has(o.got ?? ""));
  const fnOnly = hard.every((o) => FUNCTION.has(key(o)) && (o.op !== "sub" || FUNCTION.has(o.got ?? "")));
  const informal = usedInformal(input) && !usedInformal(target);
  let result: Graded["result"];
  if (!hard.length && !soft) result = "exact";
  else if (negated) result = "wrong";
  else if (!hard.length && soft <= Math.max(1, Math.ceil(n / 4))) result = "close";
  else if (hard.length === 1 && n >= 4 && fnOnly && soft <= Math.max(1, Math.floor(n / 4))) result = "close";
  else if (hard.length === 1 && n >= 8 && !soft) result = "close";
  // Un artículo de más, de menos o cambiado («a»/«an»/«the») en cualquier frase: se entiende; cuenta, con la corrección.
  else if (hard.length === 1 && !soft && ARTICLES.has(key(hard[0])) && (hard[0].op !== "sub" || ARTICLES.has(hard[0].got ?? ""))) result = "close";
  else result = "wrong";
  const note = result !== "wrong" && informal ? "Se entiende y cuenta como correcta. Por escrito se usa la forma completa o con apóstrofo, como arriba." : undefined;
  return { result, ops, note };
}

/** Calificación de una frase completa escrita (dictado, banco de palabras). */
export const gradeSentence = (input: string, target: string): Graded => gradeAnswer(input, target);

const RANK = { exact: 2, close: 1, wrong: 0 } as const;
/** Varias respuestas válidas (la expresión, sus sinónimos, otras versiones naturales): cuenta la que mejor encaje. */
export function gradeBest(input: string, targets: string[]): Graded & { target: string } {
  const list = targets.filter(Boolean);
  let best: (Graded & { target: string }) | null = null;
  for (const t of list) {
    const g = { ...gradeAnswer(input, t), target: t };
    if (!best || RANK[g.result] > RANK[best.result]) best = g;
    if (g.result === "exact") break;
  }
  return best ?? { ...gradeAnswer(input, list[0] ?? ""), target: list[0] ?? "" };
}
