import "server-only";
import { and, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { askJson } from "@/lib/ai";

/**
 * Versión fácil de la noticia del día, hecha con IA UNA vez al día para todas las personas:
 * dos niveles (A2 y B1), palabras clave, preguntas de comprensión y el clima de Edmonton en inglés sencillo.
 */
const Level = z.object({ title: z.string().min(3).max(140), paragraphs: z.array(z.string().min(3).max(400)).min(2).max(8) });
const Question = z
  .object({ q: z.string().min(3), options: z.array(z.string().min(1)).length(3), answer: z.number().int().min(0).max(2), why_es: z.string().min(3) })
  .strict();
export const EasyNewsSchema = z.object({
  summary_es: z.string().min(10).max(300),
  a2: Level,
  b1: Level,
  glossary: z.array(z.object({ term: z.string().min(1).max(40), es: z.string().min(1).max(80) })).min(3).max(8),
  questions: z.array(Question).min(2).max(4),
  weather: z.object({ en: z.string().min(5).max(300), tip_es: z.string().min(5).max(200) }).nullable(),
});
export type EasyNews = z.infer<typeof EasyNewsSchema>;

const SYSTEM = `You write the daily news for Fluye, an English app for Spanish-speaking adults who are moving to Canada (Edmonton, Alberta).
Rewrite the official news below for learners. Rules:
- Keep only facts that are in the source. Never invent numbers, names, dates or quotes.
- "a2": 4-6 very short sentences split into 2-4 paragraphs, present or simple past, the 1,000 most common words.
- "b1": 5-8 sentences in 3-5 paragraphs, natural but clear.
- Titles are short and plain. Explain why it matters to a newcomer in one sentence when it is true.
- "glossary": 5-7 useful words or short phrases that appear EXACTLY in the a2 or b1 text, with a short Mexican-Spanish translation.
- "questions": 3 comprehension questions in simple English, 3 options each, "answer" is the index (0-2) of the right option, "why_es" explains in Spanish. Exactly ONE option is correct and it must be stated in the a2 text; the other two must be clearly false according to the text (never "partly true"). Vary the position of the right answer.
- "summary_es": one sentence in Spanish with the main idea.
- "weather": if a forecast is given, 1-2 easy sentences in English about today's weather and "tip_es", a practical tip in Spanish (ropa, hielo, frío). If no forecast, null.
Be brief. Answer with compact JSON only (no markdown): {"summary_es","a2":{"title","paragraphs"},"b1":{"title","paragraphs"},"glossary":[{"term","es"}],"questions":[{"q","options","answer","why_es"}],"weather":{"en","tip_es"}|null}`;

/** Pronóstico de Edmonton (Environment and Climate Change Canada, datos abiertos). */
async function edmontonForecast(): Promise<string | null> {
  try {
    const r = await fetch("https://api.weather.gc.ca/collections/citypageweather-realtime/items/ab-50?f=json&lang=en", { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = (await r.json()) as { properties?: { forecastGroup?: { forecasts?: { period?: { textForecastName?: { en?: string } }; textSummary?: { en?: string } }[] } } };
    const f = j.properties?.forecastGroup?.forecasts ?? [];
    const lines = f.slice(0, 2).map((x) => `${x.period?.textForecastName?.en ?? ""}: ${x.textSummary?.en ?? ""}`.trim());
    return lines.filter((l) => l.length > 5).join("\n") || null;
  } catch {
    return null;
  }
}

/** Genera y guarda la versión fácil si falta. Devuelve la versión (o null si no hay IA o falló: la página usa el original). */
export async function ensureEasy(news: { day: string; title: string; body: string[]; easy?: EasyNews | null }): Promise<EasyNews | null> {
  if (news.easy) return news.easy;
  // Si falló hace poco, no reintentar en cada visita (cada intento cuesta): se vuelve a probar a los 30 minutos.
  const recentFail = await db()
    .select({ id: schema.aiUsage.id })
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.feature, "noticia"), eq(schema.aiUsage.ok, false), gte(schema.aiUsage.createdAt, new Date(Date.now() - 30 * 60_000))))
    .limit(1)
    .catch(() => []);
  if (recentFail.length) return null;
  const forecast = await edmontonForecast();
  const user = `TITLE: ${news.title}\n\nTEXT:\n${news.body.join("\n\n").slice(0, 6000)}\n\nEDMONTON FORECAST:\n${forecast ?? "(none)"}`;
  const r = await askJson({ feature: "noticia", userId: null, system: SYSTEM, user, schema: EasyNewsSchema, maxTokens: 2000 });
  if (!r.ok) return null;
  // El glosario solo con palabras que de verdad aparecen en el texto (si no, al tocarlas no se encuentran).
  const text = [...r.data.a2.paragraphs, ...r.data.b1.paragraphs].join(" ").toLowerCase();
  r.data.glossary = r.data.glossary.filter((g) => text.includes(g.term.toLowerCase()));
  await db().update(schema.dailyNews).set({ easy: r.data }).where(eq(schema.dailyNews.day, news.day)).catch(() => {});
  return r.data;
}
