import { todayNews } from "@/lib/news";
import { ensureEasy } from "@/lib/news-easy";

/**
 * Tarea diaria (Vercel Cron): baja la noticia del día y prepara su versión fácil antes de que alguien la abra.
 * Es idempotente (la versión fácil se genera una sola vez por día), así que llamarla de más no gasta. Exige
 * CRON_SECRET siempre (Vercel lo manda solo): sin la variable, nadie puede dispararla.
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("No autorizado", { status: 401 });
  const news = await todayNews();
  if (!news || news.stale) return Response.json({ ok: false, reason: "sin noticia nueva" });
  const easy = await ensureEasy(news);
  return Response.json({ ok: !!easy, day: news.day });
}
