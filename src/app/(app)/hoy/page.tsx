import Link from "next/link";
import { Suspense } from "react";
import { and, eq, gte } from "drizzle-orm";
import { Check, ChevronRight, MapIcon, Sparkles } from "lucide-react";
import { mapOf } from "@/lib/map";
import { nextStop, type Island, type Section } from "@/lib/map-rules";
import { IcoBook, IcoCards, IcoChart, IcoFlame, IcoIce, IcoTarget, IcoTrophy } from "@/components/Icons";
import { db, schema } from "@/db";
import { requireProfile, settingsOf } from "@/lib/user";
import { dueCount, lastDays, forecast, achievementTotals, itemStatus } from "@/lib/stats";
import { goalXp, levelFromXp, localDay, missionsFor, visibleStreak, addDays } from "@/lib/game";
import { greetingSay } from "@/lib/motivation";
import { HeroCoach } from "@/components/HeroCoach";
import { ROUTES } from "@/lib/content";
import { Bar } from "@/components/ui";
import { Gem } from "@/components/Nav";
import { StartButton } from "@/components/StartButton";
import { trackFor } from "@/lib/recommend";
import { seasonFor, seasonLabel, seasonRoute } from "@/lib/seasons";
import { settleAchievements, settleWeekly } from "@/lib/rewards";
import { GEMS } from "@/lib/challenges";
import { Tour } from "@/components/Tour";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { RouteIcon } from "@/components/RouteIcon";
import { petOf, pieceOf } from "@/lib/wardrobe";
import { ensureLeague } from "@/lib/league";
import { ThemeCorner } from "@/components/theme/ThemeDecor";
import { LEAGUES, PROMOTE_GEMS, addWeeks } from "@/lib/league-rules";
import { LeagueBadge } from "@/components/amigos/LeagueBadge";
import { KIND, SectionHead, SectionStops } from "@/components/map/Path";
import { UiIcon } from "@/components/ux/UiIcon";
import { PlanCard } from "@/components/PlanCard";
import { dayPlan, TOUR_V } from "@/lib/study-plan";

export const metadata = { title: "Inicio" };

const DAYS = ["D", "L", "M", "M", "J", "V", "S"];

/**
 * Inicio: responde una sola pregunta, «¿qué sigue?». Arriba, la siguiente parada de tu camino con un único botón;
 * debajo, el camino de tu sección. Lo demás del día (meta, retos, semana) va después y, en escritorio, a un lado.
 * Para practicar otra cosa está la pestaña Practicar; para lo pendiente, el botón Repasar.
 */
export default async function Today({ searchParams }: PageProps<"/hoy">) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const wantTour = sp.tour === "1";
  const s = settingsOf(profile);
  const mods = { week: true, load: true, goal: true, achievement: true, theme: true, challenges: true, ...s.hoy };
  const today = localDay(profile.tz);
  // Lo secundario (retos semanales, consejo, logro) se pide ya, pero no bloquea: llega por partes.
  const extra = loadExtra(profile, today);
  extra.catch(() => {}); // el error real lo recibe el bloque que lo espera
  const [due, week, islands, [journal]] = await Promise.all([
    dueCount(profile.userId),
    lastDays(profile, 7),
    mapOf(profile.userId),
    db()
      .select({ mood: schema.journalEntries.mood, line: schema.journalEntries.englishLine })
      .from(schema.journalEntries)
      .where(and(eq(schema.journalEntries.userId, profile.userId), eq(schema.journalEntries.day, today))),
  ]);
  const todayRow = week[week.length - 1];
  const goal = goalXp(profile.goalMinutes);
  const streak = visibleStreak(profile.streak, profile.lastGoalDay, today);
  const hour = Number(new Intl.DateTimeFormat("en", { hour: "numeric", hour12: false, timeZone: profile.tz }).format(new Date()));
  const seed = Number(today.replace(/-/g, "")) + todayRow.xp;
  const first = profile.name.split(" ")[0] || undefined;
  const say = greetingSay({ name: first, hour, streak, todayXp: todayRow.xp, goal, due, doneYesterday: profile.lastGoalDay === addDays(today, -1), sessionsToday: todayRow.reviews, hasStarted: profile.xp > 0 }, seed);

  // Tu camino: la siguiente parada, su sección y la que viene después (el resto está en «Tu viaje»).
  const next = nextStop(islands, profile.level);
  const isl: Island = islands.find((i) => i.level === (next?.island ?? profile.level)) ?? islands[0];
  const secIdx = Math.max(0, isl.sections.findIndex((x) => x.id === next?.section));
  const sec: Section | undefined = isl.sections[secIdx];
  const after: Section | undefined = isl.sections[secIdx + 1];
  const missions = missionsFor(today, profile.goalMinutes);
  const goalDone = todayRow.xp >= goal;
  const goalPct = Math.min(100, Math.round((todayRow.xp / Math.max(1, goal)) * 100));
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const plan = dayPlan({
    weekday,
    hour,
    paradaHref: next?.stop.href ?? "/explorar",
    due,
    newToday: todayRow.newItems,
    reviewsToday: todayRow.reviews,
    journalDone: !!journal && (journal.mood != null || journal.line.trim().length > 0),
    tracked: s.plan?.day === today ? s.plan.done : [],
  });

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Recorrido de bienvenida: llega aquí desde las preguntas iniciales o desde el Perfil (?tour=1). */}
      {wantTour ? (
        <Tour auto minutes={[5, 10, 15, 20].includes(Number(sp.min)) ? Number(sp.min) : 5} />
      ) : (
        // Quien ya vio el recorrido anterior lo ve una vez con lo nuevo (el plan del día y los temas de la semana).
        s.tour && (s.tourV ?? 1) < TOUR_V && <Tour auto again />
      )}
      <h1 className="sr-only">Inicio</h1>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {/* Lo que sigue: un título, un botón. */}
          <section aria-labelledby="sigue" className="path-banner">
            <ThemeCorner />
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="eyebrow path-banner-eyebrow">{next && sec ? `${isl.level} · ${isl.name.replace(/^Isla /, "")} · Sección ${sec.n}` : first ? `¡Hola, ${first}!` : "Tu camino"}</p>
                <h2 id="sigue" className="mt-1 text-[1.45rem] font-black leading-tight sm:text-3xl">
                  {next ? next.stop.title : "¡Completaste todo tu camino!"}
                </h2>
                <p className="path-banner-sub mt-1 text-sm font-bold">{next ? [KIND[next.stop.kind].label, next.stop.sub].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ") : "Sigue practicando lo que más te guste."}</p>
                {next && sec && (
                  <div className="mt-3 flex items-center gap-2.5">
                    <Bar value={sec.done} max={sec.total} color="var(--on-brand)" className="path-banner-bar h-3 max-w-56" label={`Avance de la sección ${sec.n}`} />
                    <span className="text-sm font-black tabular-nums">
                      {sec.done}/{sec.total}
                    </span>
                  </div>
                )}
              </div>
              <HeroCoach say={say} />
            </div>
            <div className="mt-4">
              <StartButton href={next ? next.stop.href : "/explorar"} label={!next ? "Ir a practicar" : profile.xp > 0 ? "Continuar" : "Empezar"} tone="onbrand" />
            </div>
          </section>

          {/* El día en tres datos de aprendizaje (no de puntos): lo nuevo, lo que toca recordar y la constancia. */}
          <ul className="stat-tiles" aria-label="Tu día">
            <li>
              <Link href="/repaso?ver=nuevas" className="stat-tile t-violet" aria-label={`Hoy aprendiste ${todayRow.newItems} ${todayRow.newItems === 1 ? "expresión nueva" : "expresiones nuevas"}`}>
                <span className="stat-tile-label">Nuevas hoy</span>
                <span className="stat-tile-value">
                  <UiIcon id="hub-vocabulario" size={26} fallback={<IcoBook size={22} />} />
                  <span>{todayRow.newItems}</span>
                </span>
              </Link>
            </li>
            <li>
              <Link href={due > 0 ? "/sesion?repaso=1" : "/repaso"} className="stat-tile t-sky" aria-label={due > 0 ? `${due} ${due === 1 ? "repaso pendiente" : "repasos pendientes"}: repasar ahora` : "Repasos al día"}>
                <span className="stat-tile-label">{due === 1 ? "Repaso" : "Repasos"}</span>
                <span className="stat-tile-value">
                  <UiIcon id="dato-repasos" size={26} fallback={<IcoCards size={22} />} />
                  <span>{due > 0 ? due : <Check size={20} strokeWidth={4} aria-hidden />}</span>
                </span>
              </Link>
            </li>
            <li>
              <a href="#tu-dia" className={`stat-tile ${goalDone ? "t-green" : "t-gold"}`} aria-label={`Meta de hoy: ${goalPct} %${goalDone ? ", cumplida" : ""}. ${profile.goalMinutes} minutos al día`}>
                <span className="stat-tile-label">{goalDone ? "Meta cumplida" : "Meta de hoy"}</span>
                <span className="stat-tile-value">
                  <UiIcon id="dato-meta" size={26} fallback={<IcoTarget size={22} />} />
                  <span>
                    {goalPct}
                    <small> %</small>
                  </span>
                </span>
              </a>
            </li>
          </ul>

          {/* El plan del día: qué toca ahora y el tema de hoy (se palomea solo). */}
          <PlanCard plan={plan} weekday={weekday} />

          {/* Tu camino: la sección en la que vas y la siguiente. */}
          {sec ? (
            <section aria-label="Tu camino" className="home-path">
              <SectionHead s={sec} id={`sec-${sec.id}`} />
              <SectionStops s={sec} hereId={next?.stop.id} />
              {after && (
                <>
                  <SectionHead s={after} id={`sec-${after.id}`} />
                  <SectionStops s={after} hereId={next?.stop.id} />
                </>
              )}
              <Link href="/mapa" className="btn btn-ghost mt-2 w-full sm:w-fit">
                <MapIcon size={20} aria-hidden /> Ver todo tu viaje (A1–C2)
              </Link>
            </section>
          ) : (
            <Link href="/mapa" className="btn btn-ghost w-full sm:w-fit">
              <MapIcon size={20} aria-hidden /> Ver todo tu viaje (A1–C2)
            </Link>
          )}
        </div>

        {/* Tu día: meta, retos, semana, consejo y logro (llega por partes) */}
        <Suspense fallback={<AsideSkeleton />}>
          <HoyAside extra={extra} profile={profile} mods={mods} week={week} goal={goal} today={today} streak={streak} due={due} />
        </Suspense>
      </div>
    </div>
  );
}

type Profile = Awaited<ReturnType<typeof requireProfile>>;
type Mods = Partial<Record<"week" | "load" | "goal" | "achievement" | "theme" | "challenges", boolean>>;

/** Datos de los módulos secundarios de Inicio (se piden en paralelo con lo principal). */
async function loadExtra(profile: Profile, today: string) {
  const [load, totals, status, weekly, frozenRows] = await Promise.all([
    forecast(profile, 7),
    achievementTotals(profile.userId),
    itemStatus(profile.userId),
    settleWeekly(profile),
    db()
      .select({ day: schema.dailyStats.day })
      .from(schema.dailyStats)
      .where(and(eq(schema.dailyStats.userId, profile.userId), eq(schema.dailyStats.frozen, 1), gte(schema.dailyStats.day, addDays(today, -6)))),
  ]);
  // Liga: alta de la semana (y cierre perezoso de la anterior) y aviso del resultado si aún no lo vio.
  const lg = await ensureLeague(profile);
  const [lastLeague] = await db().select().from(schema.leagueMembers).where(and(eq(schema.leagueMembers.userId, profile.userId), eq(schema.leagueMembers.week, addWeeks(lg.week, -1))));
  const leagueNews = lastLeague?.result && !lastLeague.seen ? { from: lastLeague.tier, result: lastLeague.result as "up" | "stay" | "down", now: lg.tier } : null;
  return { load, totals, status, weekly, frozenRows, leagueNews };
}
type Extra = ReturnType<typeof loadExtra>;

function AsideSkeleton() {
  return (
    <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5" aria-hidden>
      <div className="skel h-36" />
      <div className="skel h-52" />
      <div className="skel h-32" />
    </aside>
  );
}

async function HoyAside({ extra, profile, mods, week, goal, today, streak, due }: { extra: Extra; profile: Profile; mods: Mods; week: Awaited<ReturnType<typeof lastDays>>; goal: number; today: string; streak: number; due: number }) {
  const { totals, status, frozenRows, leagueNews, weekly, load } = await extra;
  const s = settingsOf(profile);
  const frozen = new Set(frozenRows.map((r) => r.day));
  const todayRow = week[week.length - 1];
  const missions = missionsFor(today, profile.goalMinutes);
  const lvl = levelFromXp(profile.xp);
  const learned = [...status.values()].filter((v) => v !== "suspended").length;
  const mastered = [...status.values()].filter((v) => v === "mastered").length;
  const achStats = { bestStreak: profile.bestStreak, reviews: totals.reviews, learned, mastered, roleplays: totals.roleplays, lessons: totals.lessons, recordings: totals.recordings, level: lvl.level, placement: s.placement ? 1 : 0 };
  const nextAch = ACHIEVEMENTS.filter((a) => a.value(achStats) < a.goal).sort((a, b) => b.value(achStats) / b.goal - a.value(achStats) / a.goal)[0];
  // Los logros alcanzados se pagan una sola vez (clave idempotente en el libro de gemas).
  await settleAchievements(profile.userId, ACHIEVEMENTS.filter((a) => a.value(achStats) >= a.goal));
  const hasWeek = week.some((d) => d.reviews > 0);
  const left = Math.max(0, goal - todayRow.xp);
  const goalDone = todayRow.xp >= goal;
  const season = seasonFor(today, s.season);
  const themed = ROUTES.find((r) => r.id === (s.season?.content !== false ? seasonRoute(season) : null)) ?? ROUTES.find((r) => r.areas.some((a) => profile.topics.includes(a)));
  // Componente de servidor (por petición): el regalo de bienvenida se muestra las dos primeras semanas.
  // eslint-disable-next-line react-hooks/purity
  const showGift = !!s.welcomeGift && Date.now() - new Date(profile.createdAt).getTime() < 14 * 86_400_000;
  return (
    <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5" aria-label="Tu día">
      {/* En móvil esto va debajo del camino: un separador marca que empieza lo secundario (datos del día). */}
      <p className="eyebrow mt-3 flex items-center gap-3 text-muted lg:hidden" aria-hidden>
        Tu día en números <span className="h-px flex-1 bg-line" />
      </p>
      {showGift && s.welcomeGift && (
        <Link href="/armario" className="module flex items-center gap-4 p-4 ring-2 ring-accent/40">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
            <Sparkles size={24} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-black">Tu regalo de bienvenida</span>
            <span className="block text-sm text-muted">
              {petOf(s.welcomeGift.pet)?.label ?? "Una mascota"}, {pieceOf(s.welcomeGift.piece)?.name ?? "una pieza"}, {pieceOf(s.welcomeGift.xmas)?.name ?? "una pieza navideña"} y la temática Navidad. Ya están en tu armario.
            </span>
          </span>
        </Link>
      )}
      {leagueNews && (
        <Link href="/amigos" className={`module flex items-center gap-3 p-4 ${leagueNews.result === "up" ? "ring-2 ring-good/40" : ""}`}>
          <LeagueBadge tier={leagueNews.now} size={42} />
          <span className="min-w-0 flex-1">
            <b className="block">{leagueNews.result === "up" ? `¡Subiste a la liga ${LEAGUES[leagueNews.now]}!` : leagueNews.result === "down" ? `Bajaste a la liga ${LEAGUES[leagueNews.now]}` : `Sigues en la liga ${LEAGUES[leagueNews.now]}`}</b>
            <span className="text-sm text-muted">{leagueNews.result === "up" ? `+${PROMOTE_GEMS[leagueNews.now]} gemas. Mira la nueva tabla.` : "Esta semana es otra oportunidad. Ver la tabla."}</span>
          </span>
        </Link>
      )}

      <section id="tu-dia" aria-labelledby="meta" className="module scroll-mt-24 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="meta" className="text-xl font-black">
            Tu meta de hoy
          </h2>
          <Link href="/progreso" className="flex items-center gap-1 rounded-full bg-fire-soft px-3 py-1 text-sm font-black text-fire">
            <IcoFlame size={18} /> {streak} {streak === 1 ? "día" : "días"}
          </Link>
        </div>
        <p className="mt-2 text-2xl font-black leading-tight">
          {Math.min(todayRow.xp, goal)} <span className="text-base text-muted">de {goal} XP</span>
        </p>
        <Bar value={todayRow.xp} max={goal} color="var(--brand)" className="mt-2" label="Meta diaria" />
        <p className="mt-3 text-sm font-semibold text-muted">{goalDone ? "¡Meta cumplida! Tu racha de hoy está a salvo." : todayRow.xp === 0 ? `${profile.goalMinutes} minutos bastan para cumplirla.` : `¡Solo faltan ${left} XP!`}</p>
        {profile.freezes > 0 && (
          <p className="mt-2 flex items-center gap-1 text-sm font-bold text-muted">
            <IcoIce size={16} /> {profile.freezes} {profile.freezes === 1 ? "protector de racha" : "protectores de racha"}
          </p>
        )}
        {mods.goal && (
          <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
            <IcoChart size={18} className="mr-1 inline-block align-[-4px]" />
            {profile.goalMinutes} min al día · {profile.dailyNew} expresiones nuevas como máximo · {learned} en estudio · {mastered} consolidadas.{" "}
            <Link href="/ajustes" className="font-extrabold text-brand-ink underline-offset-4 hover:underline">
              Ajustar objetivo
            </Link>
          </p>
        )}
      </section>

      {mods.challenges && (
        <section id="retos" className="module scroll-mt-24 p-5">
          <h2 className="mb-3 flex items-center justify-between gap-2 text-xl font-black">
            Retos <IcoTrophy size={26} />
          </h2>
          <p className="eyebrow mb-2 text-muted">Hoy</p>
          <ul className="flex flex-col gap-3.5">
            {missions.map((m) => {
              const v = m.value(todayRow);
              const ok = todayRow.missions.includes(m.id) || v >= m.target;
              return (
                <li key={m.id}>
                  <p className="flex items-center justify-between gap-2 text-sm font-extrabold">
                    <span>{m.label}</span>
                    <span className={ok ? "text-good" : "text-muted"}>{ok ? <Check size={18} strokeWidth={3} aria-label="cumplido" /> : `${Math.min(v, m.target)}/${m.target}`}</span>
                  </p>
                  <Bar value={v} max={m.target} color={ok ? "var(--good)" : "var(--brand)"} className="mt-1.5 h-2.5" label={m.label} />
                </li>
              );
            })}
          </ul>
          <p className="eyebrow mb-2 mt-5 text-muted">Esta semana</p>
          <ul className="flex flex-col gap-3">
            {weekly.map((w) => (
              <li key={w.id}>
                <p className="flex justify-between text-sm font-extrabold">
                  <span>{w.label}</span>
                  <span className="text-muted">{w.done ? <Check size={16} className="text-good" aria-label="cumplido" /> : `${Math.min(w.value, w.target)}/${w.target}`}</span>
                </p>
                <Bar value={w.value} max={w.target} color={w.done ? "var(--good)" : "var(--accent)"} className="mt-1 h-2.5" label={w.label} />
              </li>
            ))}
          </ul>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-black text-accent">
            <Gem size={16} /> +{GEMS.dailyMission} gemas por reto · +{GEMS.dailyGoal} por la meta · +{GEMS.weekly} por reto semanal
          </p>
        </section>
      )}

      {mods.week && (
        <section className="module p-5">
          <h2 className="mb-4 text-xl font-black">Tu semana</h2>
          <ol className="flex justify-between">
            {week.map((d) => {
              const ok = d.xp >= goal;
              const fz = frozen.has(d.day);
              const wd = new Date(d.day + "T12:00:00Z").getUTCDay();
              const isToday = d.day === today;
              return (
                <li key={d.day} className="flex flex-col items-center gap-1.5">
                  <span className={`text-[11px] font-bold ${isToday ? "text-text" : "text-muted"}`} aria-hidden>
                    {DAYS[wd]}
                  </span>
                  <span className={`day-dot ${ok ? "is-done" : fz ? "is-frozen" : d.xp > 0 ? "is-part" : ""} ${isToday ? "is-today" : ""}`}>
                    {ok ? <Check size={18} strokeWidth={3.5} aria-hidden /> : fz ? <IcoIce size={18} /> : d.xp > 0 ? "•" : "–"}
                  </span>
                  <span className="sr-only">
                    {d.day}: {fz ? "protegido con protector de racha (no estudiado)" : `${d.xp} XP`}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm text-muted">{hasWeek ? `La constancia vale más que la perfección. Mejor racha: ${profile.bestStreak} ${profile.bestStreak === 1 ? "día" : "días"}.` : "Aún no hay actividad esta semana: tu primera sesión la estrena."}</p>
        </section>
      )}

      {mods.achievement && nextAch && (
        <Link href="/progreso#logros" className="module block p-5">
          <span className="mb-2 flex items-center justify-between gap-2 text-xl font-black">
            Próximo logro <IcoTrophy size={26} />
          </span>
          <span className="block font-black">{nextAch.title}</span>
          <span className="block text-sm text-muted">{nextAch.desc}</span>
          <Bar value={nextAch.value(achStats)} max={nextAch.goal} color="var(--brand)" className="mt-3 h-2.5" label={nextAch.desc} />
          <span className="mt-2 block text-xs font-bold text-muted">
            {Math.min(nextAch.value(achStats), nextAch.goal)} de {nextAch.goal}
          </span>
        </Link>
      )}

      {mods.load && (
        <Link href={due > 0 ? "/sesion?repaso=1" : "/repaso"} className="module p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-black">
            <IcoCards size={24} /> Próximos repasos
          </h2>
          {load.some((d) => d.n > 0) ? (
            <div className="flex h-20 items-end gap-2" role="img" aria-label={`Repasos por día: ${load.map((d) => d.n).join(", ")}`}>
              {load.map((d, i) => {
                const max = Math.max(1, ...load.map((x) => x.n));
                return (
                  <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-muted">{d.n || ""}</span>
                    <div className="w-full rounded-t-md bg-accent" style={{ height: `${Math.max(3, (d.n / max) * 52)}px`, opacity: i === 0 ? 1 : 0.5 }} />
                    <span className="text-[10px] font-bold text-muted">{i === 0 ? "hoy" : DAYS[new Date(d.day + "T12:00:00Z").getUTCDay()]}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">Sin repasos programados todavía. Aparecen cuando aprendes tus primeras expresiones.</p>
          )}
        </Link>
      )}

      {mods.theme && themed && (
        <Link href={`/rutas/${themed.id}`} className="module flex items-center gap-4 p-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
            <RouteIcon name={themed.icon} route={themed.id} size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-muted">{themed.id === seasonRoute(season) ? `Para esta temporada (${seasonLabel(season).toLowerCase()})` : "Misión para ti"}</span>
            <span className="block font-black">{themed.title_es}</span>
            <span className="block text-sm text-muted">{trackFor(themed, profile.level).objective_es}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
        </Link>
      )}

      {!s.placement && (
        <Link href="/practicar/test" className="module flex items-center gap-4 p-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
            <IcoTarget size={28} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-black">Mide tu nivel cuando quieras</span>
            <span className="block text-sm text-muted">Test opcional de ≈35 min. Hoy partes de {profile.level} (lo elegiste tú).</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
        </Link>
      )}
    </aside>
  );
}
