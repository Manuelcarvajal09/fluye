import "server-only";
import { and, eq, gte, isNull, lte, ne, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { localDay } from "./game";
import { LEAGUES, addWeeks, leagueWeek, weekEnd } from "./league-rules";
import { clubReading } from "./readings";
import type { Profile } from "./user";
import { inGrace, GRACE_DAYS } from "./economy";
import { leagueView } from "./league";
import { wordProgress } from "./words";

export type Notice = { id: string; kind: "gift" | "friend" | "league" | "journal" | "reading" | "reaction" | "streak" | "review" | "info"; title: string; text: string; href: string };

/**
 * Avisos dentro de la app. Se calculan al vuelo con lo que ya existe (buzón, amistades, liga, diario, club de lectura
 * y reacciones): no hay tabla nueva ni avisos fuera de la app. Lo que requiere acción va primero.
 */
export async function noticesOf(profile: Profile): Promise<Notice[]> {
  const d = db();
  const me = profile.userId;
  const today = localDay(profile.tz);
  const week = leagueWeek();
  const club = clubReading(week);
  const since = new Date(Date.now() - 3 * 86_400_000);
  const [gifts, requests, lastLeague, journal, clubDone, reactions, todayRow, dueRows] = await Promise.all([
    d.select({ n: sql<number>`count(*)::int` }).from(schema.gifts).where(and(eq(schema.gifts.toUser, me), isNull(schema.gifts.openedAt))),
    d
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.friendships)
      .where(and(eq(schema.friendships.status, "pending"), ne(schema.friendships.requestedBy, me), or(eq(schema.friendships.userA, me), eq(schema.friendships.userB, me)))),
    d.select().from(schema.leagueMembers).where(and(eq(schema.leagueMembers.userId, me), eq(schema.leagueMembers.week, addWeeks(week, -1)))),
    d.select({ day: schema.journalEntries.day }).from(schema.journalEntries).where(and(eq(schema.journalEntries.userId, me), eq(schema.journalEntries.day, today))),
    club ? d.select({ id: schema.readingProgress.readingId }).from(schema.readingProgress).where(and(eq(schema.readingProgress.userId, me), eq(schema.readingProgress.readingId, club.id))) : Promise.resolve([]),
    d.select({ n: sql<number>`count(*)::int` }).from(schema.socialReactions).where(and(eq(schema.socialReactions.toUser, me), ne(schema.socialReactions.fromUser, me), gte(schema.socialReactions.createdAt, since))),
    d.select({ xp: schema.dailyStats.xp }).from(schema.dailyStats).where(and(eq(schema.dailyStats.userId, me), eq(schema.dailyStats.day, today))),
    d.select({ n: sql<number>`count(*)::int` }).from(schema.cards).where(and(eq(schema.cards.userId, me), lte(schema.cards.due, new Date()), eq(schema.cards.suspended, 0))),
  ]);
  const out: Notice[] = [];
  const g = gifts[0]?.n ?? 0;
  if (g > 0) out.push({ id: "gift", kind: "gift", title: g === 1 ? "Tienes un regalo en tu buzón" : `Tienes ${g} regalos en tu buzón`, text: "Ábrelo y da las gracias.", href: "/amigos" });
  const r = requests[0]?.n ?? 0;
  if (r > 0) out.push({ id: "friend", kind: "friend", title: r === 1 ? "Nueva solicitud de amistad" : `${r} solicitudes de amistad`, text: "Acéptala para estudiar acompañado.", href: "/amigos" });
  const ll = lastLeague[0];
  if (ll?.result && !ll.seen) {
    const now = LEAGUES[Math.max(0, Math.min(LEAGUES.length - 1, ll.tier + (ll.result === "up" ? 1 : ll.result === "down" ? -1 : 0)))];
    out.push({ id: "league", kind: "league", title: ll.result === "up" ? `¡Subiste a la liga ${now}!` : ll.result === "down" ? `Bajaste a la liga ${now}` : `Sigues en la liga ${now}`, text: "Mira la tabla de esta semana.", href: "/amigos" });
  }
  // Últimos dos días de la semana de liga: recordatorio para sumar XP.
  const daysLeft = Math.round((new Date(weekEnd(week) + "T12:00:00Z").getTime() - new Date(today + "T12:00:00Z").getTime()) / 86_400_000);
  if (daysLeft >= 0 && daysLeft <= 1) {
    // Con tu puesto real en tu grupo: qué te falta para subir o para no bajar.
    const lv = await leagueView(profile, new Set()).catch(() => null);
    const mine = lv?.entries.find((e) => e.me);
    const when = daysLeft === 0 ? "Hoy cierra la liga" : "Mañana cierra la liga";
    const text = !mine ? "Suma XP para subir o no bajar." : mine.zone === "up" ? `Vas en zona de ascenso a ${LEAGUES[Math.min(LEAGUES.length - 1, lv!.tier + 1)]}. ¡No la sueltes!` : mine.zone === "down" ? "Vas en zona de bajada: una sesión corta puede salvarte." : "Te mantienes. Un empujón más y podrías subir.";
    out.push({ id: `league-end:${week}:${mine?.zone ?? ""}`, kind: "league", title: when, text, href: "/amigos" });
  }
  if (!(todayRow[0]?.xp ?? 0) && profile.streak > 0) out.push({ id: `streak:${today}`, kind: "streak", title: `Cuida tu racha de ${profile.streak} ${profile.streak === 1 ? "día" : "días"}`, text: "Aún no estudias hoy: una sesión corta basta.", href: "/sesion?min=5" });
  const due = dueRows[0]?.n ?? 0;
  if (due >= 5) out.push({ id: `review:${today}`, kind: "review", title: `${due} repasos pendientes`, text: "Repasar a tiempo es lo que hace que no se te olviden.", href: "/repaso" });
  // Regalo de vocabulario listo para cobrar.
  const wp = await wordProgress(profile).catch(() => null);
  const ready = wp?.gifts.find((g) => g.state === "ready");
  if (ready) out.push({ id: `words:${ready.n}`, kind: "gift", title: `¡${ready.n.toLocaleString("es-MX")} palabras dominadas!`, text: `Cobra tu regalo: +${ready.gems} gemas${"chest" in ready ? " y un cofre" : ""}.`, href: "/palabras" });
  if (inGrace(profile.onboardedAt)) out.push({ id: "grace", kind: "info", title: `Tus primeros ${GRACE_DAYS} días no pierdes vidas`, text: "Equivócate sin miedo mientras conoces la app.", href: "/hoy?tour=1" });
  if (!journal.length) out.push({ id: `journal:${today}`, kind: "journal", title: "Registra tu día", text: "Un minuto: cómo te sentiste y una frase en inglés.", href: "/diario" });
  if (club && !clubDone.length) out.push({ id: `club:${club.id}`, kind: "reading", title: "Lectura del club de esta semana", text: club.title_es, href: `/lecturas/${club.id}` });
  const rc = reactions[0]?.n ?? 0;
  if (rc > 0) out.push({ id: `reactions:${today}`, kind: "reaction", title: rc === 1 ? "Reaccionaron a tu avance" : `${rc} reacciones a tu avance`, text: "Mira quién te animó.", href: "/amigos" });
  return out;
}
