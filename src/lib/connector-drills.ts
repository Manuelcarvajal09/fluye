// Ejercicios de conectores (puros, sin servidor: los usa la página y las pruebas).
// Cinco formatos que atacan el mismo conector desde ángulos distintos — así se recuerda de verdad:
//   gap      → completar la frase (el contexto manda)          · recog
//   meaning  → ¿qué significa? (inglés → español)               · recog
//   reverse  → ¿cómo se dice? (español → inglés)                · recog
//   role     → ¿para qué sirve? (la función: sumar, contrastar…) · recog
//   listen   → escucha la frase y elige el conector que oíste   · listen
// Los distractores salen de OTRAS funciones (en «gap» y «reverse»), así nunca hay dos respuestas válidas.

export type Cx = {
  id: string;
  term: string;
  es: string;
  alt: string[];
  note?: string;
  level: string;
  group: { id: string; label: string; short: string; color: string };
  ex: { en: string; es: string }[];
};

export type DrillKind = "gap" | "meaning" | "reverse" | "role" | "listen";
export type Drill = {
  kind: DrillKind;
  cx: Cx;
  /** Enunciado: frase con hueco (gap), término (meaning/role), español (reverse) o frase a escuchar (listen). */
  prompt: string;
  /** Traducción de la frase (se muestra al responder). */
  es?: string;
  /** Frase completa para el audio (gap y listen). */
  audio?: string;
  options: string[];
  answer: number;
};

type Rnd = () => number;
const shuffle = <T,>(a: T[], rnd: Rnd) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const pick = <T,>(a: T[], rnd: Rnd) => a[Math.floor(rnd() * a.length)];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, "").trim();
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Lo que va entre corchetes y la frase con hueco. */
export function gapOf(en: string) {
  const m = en.match(/\[([^\]]+)\]/);
  return { answer: m?.[1] ?? "", gapped: en.replace(/\[[^\]]+\]/, "_____"), full: en.replace(/[[\]]/g, "") };
}

/** Distractores: términos distintos (por texto) y, si se pide, de otra función. */
function others(cx: Cx, all: Cx[], n: number, rnd: Rnd, otherGroup: boolean) {
  const seen = new Set([norm(cx.term)]);
  // Un término que también existe en la función de este conector (p. ej. «while» es contraste y tiempo) nunca es distractor.
  const sameRole = new Set(otherGroup ? all.filter((o) => o.group.id === cx.group.id).map((o) => norm(o.term)) : []);
  const out: Cx[] = [];
  for (const o of shuffle(all, rnd)) {
    if (out.length >= n) break;
    if (o.id === cx.id || (otherGroup && o.group.id === cx.group.id) || seen.has(norm(o.term)) || sameRole.has(norm(o.term))) continue;
    seen.add(norm(o.term));
    out.push(o);
  }
  return out;
}

function withAnswer(right: string, wrong: string[], rnd: Rnd) {
  const options = shuffle([right, ...wrong], rnd);
  return { options, answer: options.indexOf(right) };
}

export function makeDrill(kind: DrillKind, cx: Cx, all: Cx[], rnd: Rnd = Math.random): Drill {
  if (kind === "gap" || kind === "listen") {
    const ex = pick(cx.ex, rnd);
    const g = gapOf(ex.en);
    const upper = /^[A-Z]/.test(g.answer) && g.answer !== "I";
    const wrong = others(cx, all, 3, rnd, kind === "gap").map((o) => (upper ? capFirst(o.term) : o.term));
    return { kind, cx, prompt: kind === "gap" ? g.gapped : g.full, es: ex.es, audio: g.full, ...withAnswer(g.answer, wrong, rnd) };
  }
  if (kind === "meaning") {
    const right = pick(cx.alt, rnd);
    const taken = new Set(cx.alt.map(norm));
    const wrong: string[] = [];
    for (const o of others(cx, all, 12, rnd, true)) {
      const w = o.alt.find((a) => !taken.has(norm(a)));
      if (w && wrong.length < 3) (wrong.push(w), taken.add(norm(w)));
    }
    return { kind, cx, prompt: cx.term, ...withAnswer(right, wrong, rnd) };
  }
  if (kind === "reverse") {
    const wrong = others(cx, all, 3, rnd, true).map((o) => o.term);
    return { kind, cx, prompt: pick(cx.alt, rnd), ...withAnswer(cx.term, wrong, rnd) };
  }
  // role: la función entre cuatro grupos distintos.
  const groups = [...new Map(all.map((o) => [o.group.id, o.group.label])).entries()].filter(([id]) => id !== cx.group.id).map(([, l]) => l);
  return { kind, cx, prompt: cx.term, ...withAnswer(cx.group.label, shuffle(groups, rnd).slice(0, 3), rnd) };
}

/**
 * Una ronda: hasta `size` ejercicios sobre los conectores de `focus` (los que toca practicar), mezclando formatos.
 * Cada conector sale al menos en «gap»; si sobra espacio, en otro formato distinto. Nunca dos seguidos del mismo conector.
 */
export function buildRound(focus: Cx[], all: Cx[], size = 10, rnd: Rnd = Math.random): Drill[] {
  if (!focus.length) return [];
  const kinds: DrillKind[] = ["meaning", "reverse", "listen", "role"];
  const first = focus.map((cx) => makeDrill("gap", cx, all, rnd));
  const second = shuffle(focus, rnd).map((cx, i) => makeDrill(kinds[i % kinds.length], cx, all, rnd));
  const pool = [...shuffle(first, rnd), ...second].slice(0, size);
  // Separa repeticiones contiguas del mismo conector.
  for (let i = 1; i < pool.length; i++) {
    if (pool[i].cx.id !== pool[i - 1].cx.id) continue;
    const j = pool.findIndex((d, k) => k > i && d.cx.id !== pool[i - 1].cx.id);
    if (j > 0) [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}
