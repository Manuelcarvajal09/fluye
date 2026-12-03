import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));
// Base de datos falsa: guarda en memoria lo que se inserta y responde vacío a las consultas.
const inserted: { table: unknown; v: unknown }[] = [];
vi.mock("@/db", () => {
  const chain = (rows: unknown[] = []) => {
    const p = Promise.resolve(rows) as Promise<unknown[]> & Record<string, unknown>;
    for (const k of ["from", "where", "groupBy", "orderBy", "limit"]) p[k] = () => chain(rows);
    return p;
  };
  return {
    schema: { aiCache: { key: "key" }, aiUsage: { userId: "u", cached: "c", createdAt: "t" }, dailyNews: {} },
    db: () => ({
      select: () => chain(),
      insert: (table: unknown) => ({
        values: (v: unknown) => {
          inserted.push({ table, v });
          const p = Promise.resolve() as Promise<void> & { onConflictDoNothing?: () => Promise<void> };
          p.onConflictDoNothing = () => Promise.resolve();
          return p;
        },
      }),
    }),
  };
});

const { askJson, extractJson } = await import("@/lib/ai");
const { EasyNewsSchema } = await import("@/lib/news-easy");

const S = z.object({ ok: z.boolean() });
const req = { feature: "prueba", userId: null, system: "s", user: "u", schema: S };

beforeEach(() => {
  inserted.length = 0;
  vi.unstubAllGlobals();
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.AI_ENABLED;
});

describe("extractJson", () => {
  it("quita cercas de código y texto alrededor", () => {
    expect(extractJson('Claro:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson("sin json")).toBeNull();
    expect(extractJson("{roto")).toBeNull();
  });
});

describe("askJson", () => {
  it("sin clave no llama a nadie y devuelve «off»", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await askJson(req)).toEqual({ ok: false, reason: "off" });
    expect(f).not.toHaveBeenCalled();
  });

  it("AI_ENABLED=0 apaga la IA aunque haya clave", async () => {
    process.env.OPENROUTER_API_KEY = "k";
    process.env.AI_ENABLED = "0";
    expect(await askJson(req)).toEqual({ ok: false, reason: "off" });
  });

  it("valida la respuesta, pide respaldo de otro proveedor y registra el costo", async () => {
    process.env.OPENROUTER_API_KEY = "k";
    const f = vi.fn(async () => new Response(JSON.stringify({ model: "m", choices: [{ message: { content: '{"ok":true}' } }], usage: { prompt_tokens: 10, completion_tokens: 3, cost: 0.0001 } })));
    vi.stubGlobal("fetch", f);
    const r = await askJson(req);
    expect(r).toEqual({ ok: true, data: { ok: true }, cached: false });
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.models).toHaveLength(2);
    expect(body.max_tokens).toBeLessThanOrEqual(600);
    expect(inserted.some((x) => (x.v as { costUsd?: number }).costUsd === 0.0001)).toBe(true);
  });

  it("si el modelo devuelve algo fuera del esquema, falla sin lanzar", async () => {
    process.env.OPENROUTER_API_KEY = "k";
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":"sí"}' } }] })));
    expect(await askJson(req)).toEqual({ ok: false, reason: "error" });
  });
});

describe("EasyNewsSchema", () => {
  const good = {
    summary_es: "Canadá abre más lugares para estudiantes.",
    a2: { title: "More places", paragraphs: ["Canada has news.", "It is good."] },
    b1: { title: "More places for students", paragraphs: ["Canada announced news.", "It helps newcomers."] },
    glossary: [{ term: "news", es: "noticias" }, { term: "places", es: "lugares" }, { term: "students", es: "estudiantes" }],
    questions: [
      { q: "What is new?", options: ["a", "b", "c"], answer: 0, why_es: "Porque sí." },
      { q: "Who?", options: ["a", "b", "c"], answer: 2, why_es: "Lo dice el texto." },
    ],
    weather: null,
  };
  it("acepta una versión válida", () => expect(EasyNewsSchema.safeParse(good).success).toBe(true));
  it("rechaza una respuesta fuera de las opciones", () => {
    const bad = { ...good, questions: [{ ...good.questions[0], answer: 3 }, good.questions[1]] };
    expect(EasyNewsSchema.safeParse(bad).success).toBe(false);
  });
});
