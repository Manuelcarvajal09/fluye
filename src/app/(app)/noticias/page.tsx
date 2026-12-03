import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { CloudSnow, ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireProfile } from "@/lib/user";
import { newsOf, recentNews, todayNews } from "@/lib/news";
import { ensureEasy } from "@/lib/news-easy";
import { vocabIn } from "@/lib/dictionary";
import { Reader } from "@/components/reading/Reader";
import { ReadingQuiz } from "@/components/reading/ReadingClient";
import { SectionHeader } from "@/components/ux/SectionHeader";

export const metadata = { title: "Noticia de Canadá" };
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Preguntas de vocabulario a partir de palabras reales del texto (con distractores del mismo texto). */
function vocabQuiz(body: string[], level: number, seed: string) {
  const words = vocabIn(body, Math.max(1, level), 12);
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = words.slice(0, 3);
  return pick.map((w, i) => {
    const others = words.filter((x) => x.term !== w.term && x.es !== w.es);
    const d1 = others[(h + i) % Math.max(1, others.length)]?.es ?? "una cosa";
    const d2 = others[(h + i + 3) % Math.max(1, others.length)]?.es ?? "un lugar";
    const opts = [w.es, d1, d2 === d1 ? "ninguna de las anteriores" : d2];
    const pos = (h + i) % 3;
    [opts[0], opts[pos]] = [opts[pos], opts[0]];
    return { q: `In this news, "${w.term}" means…`, options: opts, answer: pos, why_es: `«${w.term}» = ${w.es}.` };
  });
}

const VERSIONS = [
  { id: "facil", label: "Fácil" },
  { id: "intermedio", label: "Intermedio" },
  { id: "original", label: "Original" },
] as const;
type Version = (typeof VERSIONS)[number]["id"];

/**
 * Noticia de Canadá del día (comunicados oficiales de canada.ca). Con IA se ofrece en versión fácil (A2) e intermedia (B1),
 * con palabras clave, preguntas y el clima de Edmonton; sin IA (o si falla) se muestra el original como siempre.
 */
export default async function NewsPage({ searchParams }: PageProps<"/noticias">) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const day = typeof sp.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.dia) ? sp.dia : null;
  const [news, archive] = await Promise.all([day ? newsOf(day) : todayNews(), recentNews(14)]);
  if (!news)
    return (
      <div className="empty-state">
        <h1 className="font-display text-2xl font-extrabold">Aún no hay noticia</h1>
        <p className="max-w-sm text-muted">No pudimos traer la noticia de hoy. Inténtalo más tarde.</p>
      </div>
    );
  const id = `news:${news.day}`;
  const easy = await ensureEasy(news);
  const lvl = LEVELS.indexOf(profile.level);
  const asked = VERSIONS.find((v) => v.id === sp.v)?.id;
  const version: Version = !easy ? "original" : (asked ?? (lvl <= 1 ? "facil" : lvl <= 3 ? "intermedio" : "original"));
  const text = version === "facil" ? easy!.a2 : version === "intermedio" ? easy!.b1 : { title: news.title, paragraphs: news.body };
  const href = (v: Version) => `/noticias?${new URLSearchParams({ ...(day ? { dia: day } : {}), v })}`;
  const [done] = await db().select().from(schema.readingProgress).where(and(eq(schema.readingProgress.userId, profile.userId), eq(schema.readingProgress.readingId, id)));
  const quiz = easy && version !== "original" ? easy.questions : vocabQuiz(news.body, lvl, news.day);

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5">
      <SectionHeader art="noticias" title="Noticia de Canadá" />
      <header className="flex flex-col gap-1">
        <p className="eyebrow">Noticia de Canadá · {new Date(`${news.day}T12:00:00Z`).toLocaleDateString("es-MX", { day: "numeric", month: "long" })}</p>
        <h2 className="font-display text-3xl font-extrabold leading-tight" lang="en">
          {text.title}
        </h2>
        <p className="text-sm text-muted">
          {news.source}
          {"stale" in news && news.stale ? " · No pudimos traer la de hoy; esta es la más reciente." : ""}
        </p>
      </header>
      {easy && (
        <>
          <nav className="seg self-start" aria-label="Versión de la noticia">
            {VERSIONS.map((v) => (
              <Link key={v.id} href={href(v.id)} className="inline-flex items-center" aria-current={version === v.id ? "page" : undefined} replace scroll={false}>
                {v.label}
              </Link>
            ))}
          </nav>
          <p className="rounded-[var(--r-md)] bg-brand-soft p-3 text-sm">
            <b>En pocas palabras:</b> {easy.summary_es}
          </p>
        </>
      )}
      <Reader key={version} paragraphs={text.paragraphs} glossary={easy && version !== "original" ? easy.glossary : []} />
      {easy && version !== "original" && (
        <section className="module flex flex-col gap-2 p-4" aria-labelledby="palabras-clave">
          <h3 id="palabras-clave" className="font-black">
            Palabras clave
          </h3>
          <ul className="flex flex-wrap gap-2">
            {easy.glossary.map((g) => (
              <li key={g.term} className="rounded-full bg-surface-2 px-3 py-1 text-sm">
                <b lang="en">{g.term}</b> · {g.es}
              </li>
            ))}
          </ul>
        </section>
      )}
      {easy?.weather && (
        <section className="module flex items-start gap-3 p-4" aria-labelledby="clima">
          <CloudSnow size={28} className="shrink-0 text-brand-ink" aria-hidden />
          <div className="flex flex-col gap-1">
            <h3 id="clima" className="font-black">
              El clima en Edmonton
            </h3>
            <p lang="en">{easy.weather.en}</p>
            <p className="text-sm text-muted">{easy.weather.tip_es}</p>
          </div>
        </section>
      )}
      <p className="rounded-[var(--r-md)] bg-surface-2 p-3 text-xs text-muted">
        «{news.title}», {news.source}. Copia de la versión publicada en{" "}
        <a href={news.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold underline">
          canada.ca <ExternalLink size={12} aria-hidden />
        </a>
        . Reproducida sin fines comerciales, según los términos de uso de canada.ca.
        {easy ? " Las versiones fácil e intermedia son una adaptación hecha con IA; ante cualquier duda, vale el original." : ""}
        {easy?.weather ? " Clima: Environment and Climate Change Canada." : ""} Fluye no está afiliada al Gobierno de Canadá.
      </p>
      {quiz.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="vocab">
          <h2 id="vocab" className="text-xl font-black">
            {easy && version !== "original" ? "¿Entendiste la noticia?" : "Vocabulario de la noticia"}
          </h2>
          <ReadingQuiz key={version} id={id} questions={quiz} done={done ? { score: done.score, total: done.total } : undefined} />
        </section>
      )}
      {archive.length > 1 && (
        <section className="flex flex-col gap-2" aria-labelledby="anteriores">
          <h2 id="anteriores" className="text-lg font-black">
            Días anteriores
          </h2>
          <ul className="flex flex-col gap-1">
            {archive
              .filter((a) => a.day !== news.day)
              .map((a) => (
                <li key={a.day}>
                  <Link href={`/noticias?dia=${a.day}`} className="flex gap-2 rounded-[var(--r-md)] p-2 text-sm hover:bg-surface-2">
                    <span className="shrink-0 font-bold text-muted">{a.day.slice(5)}</span>
                    <span lang="en">{a.title}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </article>
  );
}
