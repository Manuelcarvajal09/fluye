import Link from "next/link";
import { eq } from "drizzle-orm";
import { Search, ChevronRight, MapIcon } from "lucide-react";
import { IcoBook, IcoBriefcase, IcoCards, IcoChart, IcoChat, IcoClock, IcoJournal, IcoMail, IcoMap, IcoMic, IcoMusic, IcoPencil, IcoPepper, IcoPuzzle, IcoStar, IcoTarget, IcoTv } from "@/components/Icons";
import { db, schema } from "@/db";
import { requireProfile, settingsOf } from "@/lib/user";
import { CATALOG, ERRORS, ITEMS, ROUTES, MUSIC, ROLEPLAYS, SOUNDS, SERIES, TENSES, getScene } from "@/lib/content";
import { READINGS } from "@/lib/readings";
import { dueCount, itemStatus } from "@/lib/stats";
import { recommendMission, trackFor } from "@/lib/recommend";
import { seasonFor } from "@/lib/seasons";
import { tutorTips } from "@/lib/tutor";
import { localDay } from "@/lib/game";
import { RouteIcon } from "@/components/RouteIcon";
import { SectionHeader } from "@/components/ux/SectionHeader";
import { UiIcon } from "@/components/ux/UiIcon";

export const metadata = { title: "Practicar" };

type Tile = { href: string; art: string; title: string; text: string; icon: React.ReactNode; count?: number };
type Group = { id: string; title: string; tone: string; tiles: Tile[] };

/**
 * Practicar: responde «¿qué más puedo hacer?». Todo lo que no es tu camino, ordenado por lo que quieres mejorar
 * (hablar, escuchar, leer, escribir, vocabulario, gramática). Cada cosa aparece una sola vez y a un toque.
 */
export default async function Practice() {
  const profile = await requireProfile();
  const s = settingsOf(profile);
  const [due, done, status, tips] = await Promise.all([
    dueCount(profile.userId),
    db().select({ id: schema.lessonProgress.lessonId }).from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, profile.userId)),
    itemStatus(profile.userId),
    tutorTips(profile).catch(() => []),
  ]);
  // La sugerencia que lleva a algún sitio (las que solo animan se quedan en Inicio).
  const tip = tips.find((t) => t.href);
  const doneIds = new Set(done.map((d) => d.id));
  const season = seasonFor(localDay(profile.tz), s.season);
  const rec = recommendMission({ level: profile.level, topics: profile.topics, done: doneIds, season, seasonContent: s.season?.content !== false, due: 0 });
  const mine = new Set(profile.topics);
  // Primero la sugerida; después, las de tus áreas; los puestos de entrevista tienen su propio acceso en «Hablar».
  const routes = [...ROUTES].filter((r) => !r.id.startsWith("entrevista-")).sort((a, b) => Number(b.id === rec?.route.id) - Number(a.id === rec?.route.id) || Number(b.areas.some((x) => mine.has(x))) - Number(a.areas.some((x) => mine.has(x))));
  const real = ITEMS.filter((i) => i.register || i.tags?.includes("slang")).length;
  const shows = ITEMS.filter((i) => i.shows?.length).length;
  const tv = ITEMS.filter((i) => i.tags?.includes("tv")).length;
  const contractions = ITEMS.filter((i) => i.type === "contraction").length;
  const interviews = ROUTES.filter((r) => r.id.startsWith("entrevista-")).length;
  const n = (x: number) => x.toLocaleString("es-MX");
  // Palabra sugerida: la más frecuente del catálogo que aún no estudias ni declaraste conocer, desde tu nivel.
  const known = new Set(s.known ?? []);
  const lv = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const word = CATALOG.find((c) => c.status === "complete" && !c.dupOf && lv.indexOf(c.level) >= lv.indexOf(profile.level) && c.pos !== "det" && c.pos !== "pron" && !status.has(c.id) && !known.has(c.id) && (s.explicit === true || !c.register));

  const groups: Group[] = [
    {
      id: "hablar",
      title: "Hablar",
      tone: "tone-sky",
      tiles: [
        { href: "/practicar", art: "hub-conversaciones", title: "Conversaciones", text: `${ROLEPLAYS.length} situaciones guiadas`, icon: <IcoChat size={30} /> },
        { href: "/practicar/entrevistas", art: "hub-entrevistas", title: "Entrevistas de trabajo", text: `${interviews} puestos, 3 dificultades`, icon: <IcoBriefcase size={30} /> },
        { href: "/sonidos", art: "hub-pronunciacion", title: "Pronunciación", text: `${SOUNDS.length} sonidos y ritmo`, icon: <IcoMic size={30} /> },
      ],
    },
    {
      id: "escuchar",
      title: "Escuchar",
      tone: "tone-violet",
      tiles: [
        { href: "/series", art: "hub-series", title: "Inglés de series", text: `${SERIES.length} escenas sin subtítulos`, icon: <IcoTv size={30} /> },
        { href: "/musica", art: "hub-musica", title: "Música", text: `${MUSIC.length} ejercicios de oído`, icon: <IcoMusic size={30} /> },
      ],
    },
    {
      id: "leer",
      title: "Leer",
      tone: "tone-gold",
      tiles: [
        { href: "/lecturas", art: "hub-lecturas", title: "Lecturas", text: `${READINGS.length} textos sobre la vida en Canadá`, icon: <IcoBook size={30} /> },
        { href: "/noticias", art: "hub-noticias", title: "Noticia de Canadá", text: "La de hoy, con ayuda", icon: <IcoMail size={30} /> },
      ],
    },
    {
      id: "escribir",
      title: "Escribir",
      tone: "tone-pink",
      tiles: [
        { href: "/diario", art: "hub-diario", title: "Diario", text: "Unas líneas al día", icon: <IcoJournal size={30} /> },
        { href: "/practicar/corrige", art: "hub-corrige", title: "Corrige la frase", text: `${ERRORS.length} errores típicos`, icon: <IcoPencil size={30} /> },
      ],
    },
    {
      id: "vocabulario",
      title: "Vocabulario",
      tone: "tone-green",
      tiles: [
        { href: "/palabras", art: "hub-vocabulario", title: "Vocabulario esencial", text: "Las palabras más usadas", icon: <IcoStar size={30} /> },
        { href: "/repaso", art: "hub-repaso", title: "Tarjetas de repaso", text: due ? `${due} ${due === 1 ? "pendiente" : "pendientes"}` : "Al día", icon: <IcoCards size={30} />, count: due },
        { href: "/biblioteca", art: "hub-biblioteca", title: "Biblioteca", text: `${n(ITEMS.length)} expresiones`, icon: <IcoBook size={30} /> },
        { href: "/biblioteca/colecciones", art: "hub-colecciones", title: "Mis colecciones", text: "Tus listas para estudiar", icon: <IcoMap size={30} /> },
        { href: "/biblioteca?tag=real", art: "hub-ingles-real", title: "Inglés real", text: `${n(real)} de slang y sarcasmo`, icon: <IcoPepper size={30} /> },
        { href: "/biblioteca?tag=shows", art: "hub-para-series", title: "Para tus series", text: `${n(shows)} expresiones`, icon: <IcoTv size={30} /> },
        { href: "/biblioteca?tag=tv", art: "hub-phrasal", title: "Phrasal verbs", text: `${n(tv)} de series y películas`, icon: <IcoPuzzle size={30} /> },
        { href: "/biblioteca?type=contraction", art: "hub-contracciones", title: "Contracciones", text: `${contractions}: wanna, gonna, gotta…`, icon: <IcoChat size={30} /> },
      ],
    },
    {
      id: "gramatica",
      title: "Gramática y exámenes",
      tone: "tone-fire",
      tiles: [
        { href: "/practicar/gramatica", art: "hub-gramatica", title: "Gramática", text: `${TENSES.length} unidades en contexto`, icon: <IcoPuzzle size={30} /> },
        { href: "/practicar/ielts", art: "hub-ielts", title: "Guía del IELTS", text: "Cómo es y qué practicar", icon: <IcoTarget size={30} /> },
        { href: "/practicar/test", art: "hub-test", title: "Test de nivel", text: s.placement ? `Último: ${s.placement.level}` : "Mide tu nivel (≈35 min)", icon: <IcoChart size={30} /> },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      <SectionHeader art="explorar" title="Practicar" compact>
        <p className="max-w-prose text-muted">Elige qué quieres mejorar hoy. Tu camino sigue en Inicio.</p>
        <form action="/biblioteca" className="relative max-w-xl">
          <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="q" className="sr-only">
            Buscar una palabra o expresión
          </label>
          <input id="q" name="q" placeholder="Busca: give up, I'm down…" className="h-13 w-full rounded-2xl border-2 border-line bg-surface pl-12 pr-4 font-bold outline-none focus:border-accent" />
        </form>
      </SectionHeader>

      {tip?.href && (
        <Link href={tip.href === "/sesion" ? "/sesion?repaso=1" : tip.href} className="tip-card items-center">
          <span className="shrink-0" aria-hidden>
            <IcoStar size={30} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="eyebrow block text-accent">Sugerencia para ti</b>
            <span className="mt-0.5 block text-sm font-semibold leading-snug">{tip.text}</span>
          </span>
          <ChevronRight size={20} className="shrink-0 text-accent" aria-hidden />
        </Link>
      )}

      {/* Sin pensar: una sesión mezclada del tiempo que tengas. */}
      <section aria-labelledby="libre" className="module flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="hub-tile-ico tone-green shrink-0" aria-hidden>
            <UiIcon id="hub-sesion-libre" fallback={<IcoClock size={30} />} />
          </span>
          <div className="min-w-0">
            <h2 id="libre" className="font-black leading-tight">
              Sesión libre
            </h2>
            <p className="text-sm text-muted">Repasos y expresiones nuevas, mezclados. ¿Cuánto tiempo tienes?</p>
          </div>
        </div>
        <div className="quick-row grid grid-cols-4 sm:flex" role="group" aria-label="Duración de la sesión libre">
          {[5, 10, 15, 20].map((m) => (
            <Link key={m} href={`/sesion?min=${m}`} className={`chip-btn justify-center !px-2 ${m === profile.goalMinutes ? "is-on" : ""}`}>
              {m} min
            </Link>
          ))}
        </div>
      </section>

      {/* Misiones por tema: una fila deslizable, la sugerida primero. */}
      <section aria-labelledby="misiones" className="hub-group">
        <h2 id="misiones">Misiones por tema</h2>
        {routes.length ? (
          <ul className="hub-scroll">
            {routes.map((r) => {
              const t = trackFor(r, profile.level);
              const sc = getScene(r.scene);
              const finished = r.tracks.filter((x) => doneIds.has(x.lesson.id)).length;
              return (
                <li key={r.id} className="contents">
                  <Link href={`/rutas/${r.id}`} className="module hub-card">
                    {sc ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ilustración local
                      <img src={sc.file} alt="" width={400} height={250} loading="lazy" />
                    ) : (
                      <span className="grid aspect-[16/10] w-full place-items-center bg-brand-soft text-brand-ink">
                        <RouteIcon name={r.icon} route={r.id} size={32} />
                      </span>
                    )}
                    <span>
                      {r.id === rec?.route.id && <span className="text-[0.68rem] font-black uppercase tracking-wide text-accent">Sugerida para ti</span>}
                      <b className="line-clamp-2 leading-tight">{r.title_es}</b>
                      <span className="mt-auto flex items-center gap-2 pt-1 text-xs font-bold text-muted">
                        {t.minutes} min · {t.band}
                        <span className="ml-auto flex items-center gap-0.5" aria-label={`${finished} de ${r.tracks.length} misiones hechas`}>
                          {r.tracks.map((x) => (
                            <span key={x.id} className={`h-1.5 w-3 rounded-full ${doneIds.has(x.lesson.id) ? "bg-good" : "bg-line"}`} />
                          ))}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            <li className="contents">
              <Link href="/rutas" className="module hub-card items-center justify-center gap-2 p-4 text-center font-black text-brand-ink">
                Ver todas las misiones <ChevronRight size={20} aria-hidden />
              </Link>
            </li>
          </ul>
        ) : (
          <p className="module-quiet p-5 text-muted">Las misiones temáticas aparecerán aquí.</p>
        )}
      </section>

      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`} className="hub-group">
          <h2 id={`g-${g.id}`}>{g.title}</h2>
          <ul className="hub-grid">
            {g.tiles.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className={`module hub-tile relative ${g.tone}`}>
                  <span className="hub-tile-ico" aria-hidden>
                    <UiIcon id={t.art} fallback={t.icon} />
                  </span>
                  <span className="min-w-0">
                    <b>{t.title}</b>
                    <small>{t.text}</small>
                  </span>
                  {!!t.count && <span className="count-badge">{t.count > 99 ? "99+" : t.count}</span>}
                </Link>
              </li>
            ))}
            {g.id === "vocabulario" && word && (
              <li className="col-span-2 md:col-span-1">
                <Link href={`/biblioteca/${word.id}`} className={`module hub-tile relative ${g.tone}`}>
                  <small className="!mt-0 font-bold">Palabra de tu nivel que aún no estudias</small>
                  <span className="min-w-0">
                    <b className="font-display !text-2xl" lang="en">
                      {word.term}
                    </b>
                    <small>{word.es}</small>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      ))}

      <Link href="/mapa" className="module flex items-center gap-4 p-4">
        <span className="hub-tile-ico tone-green shrink-0 text-brand-ink" aria-hidden>
          <UiIcon id="hub-viaje" fallback={<MapIcon size={26} />} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-black">Tu viaje completo</b>
          <span className="block text-sm text-muted">Todas las lecciones, de A1 a C2, isla por isla.</span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
      </Link>
    </div>
  );
}
