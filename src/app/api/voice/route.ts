import { z } from "zod";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { apiProfile } from "@/lib/user";
import { aiEnabled } from "@/lib/ai";
import { isOwner } from "@/lib/owner";
import { PET_VOICES, PET_VOICE_DAILY } from "@/lib/pet-voice";

/**
 * Voz de la mascota: convierte su respuesta en audio con Kokoro (OpenRouter, ~0.99 USD por millón de caracteres).
 * Tiene su propio tope diario y no gasta los usos de IA. El navegador guarda cada audio para no pedirlo dos veces.
 */
const Body = z.object({ text: z.string().trim().min(1).max(400), voice: z.enum(PET_VOICES.map((v) => v.id) as [string, ...string[]]) });
const MODEL = "hexgrad/kokoro-82m";

export async function POST(req: Request) {
  const profile = await apiProfile();
  if (!profile) return Response.json({ error: "no autorizado" }, { status: 401 });
  if (!aiEnabled()) return Response.json({ error: "voz no disponible" }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "datos inválidos" }, { status: 400 });
  const { text, voice } = parsed.data;
  const d = db();
  const U = schema.aiUsage;
  // Cuota atómica: se reserva el uso y luego se cuenta (peticiones simultáneas no pasan todas el tope).
  const [row] = await d.insert(U).values({ userId: profile.userId, feature: "voz", model: MODEL }).returning({ id: U.id });
  if (!isOwner(profile.userId)) {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    const [r] = await d.select({ n: sql<number>`count(*)::int` }).from(U).where(and(eq(U.userId, profile.userId), eq(U.feature, "voz"), gte(U.createdAt, since)));
    if ((r?.n ?? 0) > PET_VOICE_DAILY) {
      await d.delete(U).where(eq(U.id, row.id));
      return Response.json({ error: "tope de voz de hoy" }, { status: 429 });
    }
  }
  const res = await fetch("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST",
    signal: AbortSignal.timeout(20_000),
    headers: {
      authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "content-type": "application/json",
      "http-referer": process.env.NEXT_PUBLIC_APP_URL ?? "https://ingles.storem.com.mx",
      "x-title": "Fluye",
    },
    body: JSON.stringify({ model: MODEL, input: text.replace(/[[\]]/g, ""), voice, response_format: "mp3" }),
  }).catch(() => null);
  const ok = !!res?.ok && (res.headers.get("content-type") ?? "").includes("audio");
  await d.update(U).set({ costUsd: ok ? text.length * 0.99e-6 : 0, ok }).where(eq(U.id, row.id)).catch(() => {});
  if (!ok || !res) return Response.json({ error: "no se pudo generar la voz" }, { status: 502 });
  return new Response(res.body, { headers: { "content-type": "audio/mpeg", "cache-control": "private, no-store" } });
}
