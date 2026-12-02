// Comparación tolerante de respuestas escritas y de lo que reconoce el micrófono.

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function levenshtein(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** exact = igual (o equivalente); close = casi (cuenta como acierto, con la corrección a la vista); wrong. */
export function checkTyped(input: string, expected: string): "exact" | "close" | "wrong" {
  return gradeAnswer(input, expected).result;
}

/** Contracciones estándar: equivalen a la forma completa sin ninguna observación. */
const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are", "it's": "it is", "that's": "that is", "what's": "what is",
  "he's": "he is", "she's": "she is", "there's": "there is", "here's": "here is", "who's": "who is", "where's": "where is",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not", "isn't": "is not",
  "aren't": "are not", "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not",
  "couldn't": "could not", "wouldn't": "would not", "shouldn't": "should not", "mustn't": "must not",
  "i'll": "i will", "you'll": "you will", "he'll": "he will", "she'll": "she will", "we'll": "we will", "they'll": "they will", "it'll": "it will",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have", "i'd": "i would", "you'd": "you would", "we'd": "we would", "they'd": "they would",
  "let's": "let us",
};
/**
 * Se entienden y se aceptan, pero no son la forma escrita correcta: la respuesta cuenta y se muestra cómo se escribe.
 * Contracciones sin apóstrofo (solo las que no son otra palabra: «ill», «its», «were», «hed» no) e inglés hablado.
 */
const INFORMAL: Record<string, string> = {
  im: "i am", youre: "you are", theyre: "they are", thats: "that is", whats: "what is", theres: "there is", wheres: "where is",
  dont: "do not", doesnt: "does not", didnt: "did not", cant: "can not", isnt: "is not", arent: "are not", wasnt: "was not", werent: "were not",
  havent: "have not", hasnt: "has not", couldnt: "could not", wouldnt: "would not", shouldnt: "should not", ive: "i have", youve: "you have",
  youll: "you will", theyll: "they will", id: "i would", lets: "let us",
  gonna: "going to", wanna: "want to", gotta: "got to", gimme: "give me", lemme: "let me", kinda: "kind of", sorta: "sort of", dunno: "do not know",
  ya: "you", u: "you", ur: "your", r: "are", pls: "please", plz: "please", thx: "thanks", cuz: "because", coz: "because",
};
/** Palabras «de apoyo»: si sobra o falta una en una frase larga, se acepta como casi (con la corrección a la vista). */
const FUNCTION = new Set(["a", "an", "the", "i", "in", "am", "is", "are", "was", "were", "be", "to", "of", "in", "on", "at", "for", "do", "does", "it", "my", "your", "and", "that", "so"]);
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

export const words = (s: string) =>
  normalize(s)
    .split(" ")
    .flatMap((w) => (CONTRACTIONS[w] ?? INFORMAL[w] ?? w).split(" "))
    .filter(Boolean);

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
    const i = pool.findIndex((x) => x === w || isTypo(w, x));
    if (i >= 0) pool.splice(i, 1);
    return { word: w, ok: i >= 0 };
  });
  const ratio = t.length ? marks.filter((m) => m.ok).length / t.length : 0;
  return { marks, ratio };
}

export type WordOp = { op: "ok" | "missing" | "extra" | "sub" | "near"; want?: string; got?: string };

/**
 * Alineación palabra por palabra (distancia de edición sobre palabras, con contracciones expandidas).
 * "near" = la palabra se parece mucho (error de una letra); "sub" = otra palabra; "missing"/"extra" = omitida/añadida.
 */
export function alignWords(target: string, heard: string): WordOp[] {
  const t = words(target);
  const h = words(heard);
  const same = (a: string, b: string) => a === b;
  // Error de dedo: una letra en palabras cortas, dos en las largas («goin» → going, «recieve» → receive).
  const near = (a: string, b: string) => isTypo(a, b);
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
        ops.push({ op: c === 0 ? "ok" : c < 1 ? "near" : "sub", want: t[i - 1], got: h[j - 1] });
        i--, j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + 1)) < 1e-9) {
      ops.push({ op: "missing", want: t[i - 1] });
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
  else result = "wrong";
  const note = result !== "wrong" && informal ? "Se entiende y cuenta como correcta. Por escrito se usa la forma completa o con apóstrofo, como arriba." : undefined;
  return { result, ops, note };
}

/** Calificación de una frase completa escrita (dictado, banco de palabras). */
export const gradeSentence = (input: string, target: string): Graded => gradeAnswer(input, target);
