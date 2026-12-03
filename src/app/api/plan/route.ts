import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { apiProfile, settingsOf } from "@/lib/user";
import { localDay } from "@/lib/game";

/** Marca un paso del plan de hoy como hecho (tema del día o charla). Solo guarda el día en curso. */
const Body = z.object({ step: z.enum(["tema", "charla"]) });

export async function POST(req: Request) {
  const profile = await apiProfile();
  if (!profile) return Response.json({ error: "no autorizado" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "datos inválidos" }, { status: 400 });
  const today = localDay(profile.tz);
  const s = settingsOf(profile);
  const done = s.plan?.day === today ? s.plan.done : [];
  if (!done.includes(parsed.data.step)) {
    await db()
      .update(schema.profiles)
      .set({ settings: { ...s, plan: { day: today, done: [...done, parsed.data.step] } } })
      .where(eq(schema.profiles.userId, profile.userId));
  }
  return Response.json({ ok: true });
}
