/**
 * Filtro de correcciones de la IA: a veces «corrige» algo que ya estaba bien (p. ej. marca «I love snow sports»
 * como error cuando la persona escribió exactamente eso) o inventa un fragmento que nadie escribió.
 * Una corrección solo se muestra si el fragmento «mal» está en lo que la persona escribió y si de verdad cambia algo.
 *  - casual (charla): mayúsculas y puntuación no cuentan como error, igual que en un chat.
 *  - estricto (diario): las mayúsculas sí cuentan (p. ej. «i» → «I»), pero tiene que haber un cambio real.
 */
export type Fix = { wrong: string; right: string; why_es: string };

const loose = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
const exact = (s: string) => s.replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();

export function isRealFix(fix: Fix | null | undefined, source: string, mode: "casual" | "strict"): fix is Fix {
  if (!fix) return false;
  const w = loose(fix.wrong), r = loose(fix.right);
  if (!w || !loose(source).includes(w)) return false;
  if (mode === "casual") return w !== r;
  // Estricto: si solo cambia la puntuación final no vale; si cambia una mayúscula (i → I) sí.
  return exact(fix.wrong).replace(/[.,!?;:]+$/, "") !== exact(fix.right).replace(/[.,!?;:]+$/, "");
}
