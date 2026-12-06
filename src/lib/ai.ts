import "server-only";
import { createHash } from "node:crypto";
import { and, eq, gte, ne, sql } from "drizzle-orm";
import type { z } from "zod";
import { db, schema } from "@/db";
import { isOwner } from "@/lib/owner";

/**
 * IA de Fluye vía OpenRouter, con gasto controlado:
 * - Modelo principal barato y uno de respaldo de otro proveedor (OpenRouter cambia solo si el primero falla).
 * - Caché por hash del pedido: la misma pregunta no se paga dos veces.
 * - Cuota diaria por persona (el propietario no tiene tope) y registro de cada llamada con su costo.
 * - Interruptor AI_ENABLED=0 para apagar todo sin desplegar; sin clave, la app sigue igual que sin IA.
 * Nunca lanza: si algo falla devuelve null y la pantalla muestra su versión sin IA.
 */
export const AI_MODELS = {
  main: "anthropic/claude-haiku-5.5",
  fallback: "openai/gpt-5.6-luna",
  bulk: "deepseek/deepseek-v4.1-flash",
} as const;

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 30);
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export const aiEnabled = () => !!process.env.OPENROUTER_API_KEY && process.env.AI_ENABLED !== "0";

/** Quita las cercas de código y toma el primer objeto JSON del texto. */
export function extractJson(text: string): unknown {
  const t = text.replace(/```(?:json)?/gi, "").trim();
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch {
    return null;
  }
}

/** Usos de IA (no servidos desde caché) que lleva la persona desde las 00:00 UTC. La voz de la mascota tiene su propio tope. */
export async function aiUsedToday(userId: string) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const [r] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.aiUsage)
    // Solo cuentan los usos que salieron bien: si la IA falla (tiempo agotado, respuesta rota), no se pierde el turno.
    .where(and(eq(schema.aiUsage.userId, userId), eq(schema.aiUsage.cached, false), eq(schema.aiUsage.ok, true), ne(schema.aiUsage.feature, "voz"), gte(schema.aiUsage.createdAt, since)));
  return r?.n ?? 0;
}

/** Cuántos usos de IA le quedan hoy a la persona (el propietario no tiene tope). */
export async function aiQuota(userId: string) {
  if (isOwner(userId)) return { limit: DAILY_LIMIT, used: 0, left: DAILY_LIMIT, unlimited: true };
  const used = await aiUsedToday(userId).catch(() => 0);
  return { limit: DAILY_LIMIT, used, left: Math.max(0, DAILY_LIMIT - used), unlimited: false };
}

type Req<T> = {
  /** Nombre corto de la función (noticia, diario, explica…): para el registro y la caché. */
  feature: string;
  /** Persona que lo pide (para la cuota). null = tarea global, como la noticia del día. */
  userId: string | null;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
  model?: keyof typeof AI_MODELS;
  temperature?: number;
  /** false para no guardar en caché (p. ej. una conversación). */
  cache?: boolean;
};

export type AiResult<T> = { ok: true; data: T; cached: boolean } | { ok: false; reason: "off" | "quota" | "error" };

export async function askJson<T>(r: Req<T>): Promise<AiResult<T>> {
  if (!aiEnabled()) return { ok: false, reason: "off" };
  const model = AI_MODELS[r.model ?? "main"];
  const key = createHash("sha256").update(`${r.feature}|${model}|${r.system}|${r.user}`).digest("hex");
  const d = db();
  // Fila reservada antes de llamar al modelo (ver la cuota más abajo): el resultado se escribe sobre ella.
  let reserved: number | undefined;
  const log = (v: Partial<typeof schema.aiUsage.$inferInsert>) =>
    (reserved !== undefined
      ? d.update(schema.aiUsage).set({ model, ...v }).where(eq(schema.aiUsage.id, reserved))
      : d.insert(schema.aiUsage).values({ userId: r.userId, feature: r.feature, model, ...v })
    ).catch(() => {});

  if (r.cache !== false) {
    const [hit] = await d.select().from(schema.aiCache).where(eq(schema.aiCache.key, key)).catch(() => []);
    const parsed = hit ? r.schema.safeParse(hit.response) : null;
    if (parsed?.success) {
      await log({ cached: true });
      return { ok: true, data: parsed.data, cached: true };
    }
  }
  if (r.userId && !isOwner(r.userId)) {
    // Cuota atómica: primero se reserva el uso y luego se cuenta. Así N peticiones simultáneas no pasan todas el tope.
    const [row] = await d.insert(schema.aiUsage).values({ userId: r.userId, feature: r.feature, model }).returning({ id: schema.aiUsage.id }).catch(() => []);
    reserved = row?.id;
    if ((await aiUsedToday(r.userId).catch(() => 0)) > DAILY_LIMIT) {
      if (reserved !== undefined) await d.delete(schema.aiUsage).where(eq(schema.aiUsage.id, reserved)).catch(() => {});
      return { ok: false, reason: "quota" };
    }
  }

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: {
        authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "content-type": "application/json",
        "http-referer": process.env.NEXT_PUBLIC_APP_URL ?? "https://ingles.storem.com.mx",
        "x-title": "Fluye",
      },
      body: JSON.stringify({
        models: r.model && r.model !== "main" ? [model] : [model, AI_MODELS.fallback],
        messages: [
          { role: "system", content: r.system },
          { role: "user", content: r.user },
        ],
        max_tokens: r.maxTokens ?? 600,
        temperature: r.temperature ?? 0.3,
        response_format: { type: "json_object" },
        usage: { include: true },
        // Sin «pensar» antes de responder: estas tareas no lo necesitan y el razonamiento triplica el costo y el tiempo.
        reasoning: { enabled: false },
      }),
    });
    const j = (await res.json().catch(() => null)) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
    } | null;
    const usage = { model: j?.model ?? model, promptTokens: j?.usage?.prompt_tokens ?? 0, completionTokens: j?.usage?.completion_tokens ?? 0, costUsd: j?.usage?.cost ?? 0 };
    const parsed = r.schema.safeParse(extractJson(j?.choices?.[0]?.message?.content ?? ""));
    if (!res.ok || !parsed.success) {
      await log({ ...usage, ok: false });
      return { ok: false, reason: "error" };
    }
    await log(usage);
    if (r.cache !== false) await d.insert(schema.aiCache).values({ key, feature: r.feature, response: parsed.data as object }).onConflictDoNothing().catch(() => {});
    return { ok: true, data: parsed.data, cached: false };
  } catch {
    await log({ ok: false });
    return { ok: false, reason: "error" };
  }
}

/** Gasto de los últimos días (para Admin). */
export async function aiSpend(days = 30) {
  const since = new Date(Date.now() - days * 86_400_000);
  return db()
    .select({
      feature: schema.aiUsage.feature,
      calls: sql<number>`count(*) filter (where not ${schema.aiUsage.cached})::int`,
      cached: sql<number>`count(*) filter (where ${schema.aiUsage.cached})::int`,
      failed: sql<number>`count(*) filter (where not ${schema.aiUsage.ok})::int`,
      cost: sql<number>`coalesce(sum(${schema.aiUsage.costUsd}), 0)::float`,
    })
    .from(schema.aiUsage)
    .where(gte(schema.aiUsage.createdAt, since))
    .groupBy(schema.aiUsage.feature);
}
