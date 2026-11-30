import { z } from "zod";
import { apiProfile } from "@/lib/user";
import { claimWordGift } from "@/lib/words";
import { WORD_GIFTS } from "@/lib/words-rules";

const Body = z.object({ action: z.literal("claim"), n: z.number().int().refine((n) => WORD_GIFTS.some((g) => g.n === n)) });

/** Regalos del vocabulario esencial: cobra el de un hito de palabras dominadas. */
export async function POST(req: Request) {
  const profile = await apiProfile();
  if (!profile) return Response.json({ error: "no autorizado" }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "datos inválidos" }, { status: 400 });
  const r = await claimWordGift(profile, p.data.n);
  return Response.json(r, { status: r.ok ? 200 : 409 });
}
