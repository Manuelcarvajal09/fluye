import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { apiProfile, settingsOf } from "@/lib/user";
import { getItem } from "@/lib/content";
import { ensureCards } from "@/lib/cards";
import { recordProgress } from "@/lib/progress";
import { MY, isMine } from "@/lib/user-cards";

/**
 * Tarjetas propias (como en Anki) y acciones del buscador del Repaso. Todo se filtra por la persona de la sesión.
 * Una tarjeta propia crea sus 4 tarjetas FSRS al guardarse y desde ahí vive en tus repasos como cualquier otra.
 */
const MAX_CARDS = 3000;
const txt = (n: number) => z.string().trim().max(n);
const Fields = { front: txt(120).min(1), back: txt(200).min(1), example: txt(300).default(""), exampleEs: txt(300).default(""), note: txt(300).default("") };
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), ...Fields }),
  z.object({ action: z.literal("update"), id: z.string().max(40), ...Fields }),
  z.object({ action: z.literal("delete"), id: z.string().max(40) }),
  z.object({ action: z.enum(["suspend", "resume"]), items: z.array(z.string().max(100)).min(1).max(200) }),
]);

const newId = () => `${MY}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export async function POST(req: Request) {
  const profile = await apiProfile();
  if (!profile) return Response.json({ error: "no autorizado" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "datos inválidos" }, { status: 400 });
  const b = parsed.data;
  const d = db();
  const uid = profile.userId;
  const mine = (id: string) => and(eq(schema.userCards.id, id), eq(schema.userCards.userId, uid));

  if (b.action === "create") {
    const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(schema.userCards).where(eq(schema.userCards.userId, uid));
    if (n >= MAX_CARDS) return Response.json({ error: `Máximo ${MAX_CARDS} tarjetas propias` }, { status: 400 });
    const id = newId();
    await d.insert(schema.userCards).values({ id, userId: uid, front: b.front, back: b.back, example: b.example, exampleEs: b.exampleEs, note: b.note });
    if (await ensureCards(uid, id, new Date(), settingsOf(profile).retention)) await recordProgress(profile, { newItems: 1 });
    return Response.json({ ok: true, id });
  }
  if (b.action === "update") {
    const r = await d.update(schema.userCards).set({ front: b.front, back: b.back, example: b.example, exampleEs: b.exampleEs, note: b.note, updatedAt: new Date() }).where(mine(b.id)).returning({ id: schema.userCards.id });
    return r.length ? Response.json({ ok: true }) : Response.json({ error: "no existe" }, { status: 404 });
  }
  if (b.action === "delete") {
    if (!isMine(b.id)) return Response.json({ error: "no existe" }, { status: 404 });
    // Primero sus tarjetas FSRS (si algo falla a medias, no quedan repasos huérfanos); el historial se conserva.
    await d.delete(schema.cards).where(and(eq(schema.cards.userId, uid), eq(schema.cards.itemId, b.id)));
    const r = await d.delete(schema.userCards).where(mine(b.id)).returning({ id: schema.userCards.id });
    if (!r.length) return Response.json({ error: "no existe" }, { status: 404 });
    return Response.json({ ok: true });
  }
  // Pausar / reanudar desde el buscador: contenido curado o tarjetas propias de esta persona.
  const items = b.items.filter((id) => (isMine(id) ? true : !!getItem(id)));
  if (!items.length) return Response.json({ error: "datos inválidos" }, { status: 400 });
  await d
    .update(schema.cards)
    .set({ suspended: b.action === "suspend" ? 1 : 0 })
    .where(and(eq(schema.cards.userId, uid), inArray(schema.cards.itemId, items)));
  return Response.json({ ok: true });
}
