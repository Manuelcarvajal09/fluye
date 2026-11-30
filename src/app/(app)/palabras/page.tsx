import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, RotateCcw } from "lucide-react";
import { requireProfile } from "@/lib/user";
import { wordProgress, wordsOf } from "@/lib/words";
import { BATCH, WORD_LEVELS, batchCount, batchSlice, nextGift, type WordLevel } from "@/lib/words-rules";
import { AudioButton, Bar } from "@/components/ui";
import { WordGifts } from "@/components/words/WordGifts";
import { SectionHeader } from "@/components/ux/SectionHeader";

export const metadata = { title: "Vocabulario esencial" };
/** Lo que enseña una sesión de 15 minutos con una lista concreta (ver buildSession, rama «only»). */
const WORDS_PER_SESSION = 10;

/** Lotes a mostrar: el primero, el último y dos a cada lado del actual; 0 marca un salto («…»). */
function windowOf(cur: number, pages: number): number[] {
  const keep = [...new Set([1, pages, cur - 2, cur - 1, cur, cur + 1, cur + 2])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return keep.flatMap((n, i) => (i > 0 && n - keep[i - 1] > 1 ? [0, n] : [n]));
}

const STATE = { new: { label: "Nueva", cls: "" }, learning: { label: "Aprendiendo", cls: "is-learning" }, mastered: { label: "Dominada", cls: "is-mastered" } } as const;

/**
 * Vocabulario esencial: las palabras más usadas del inglés por nivel (A1 = las 1.000 primeras … C2), en lotes de 25,
 * con imagen cuando la palabra se puede dibujar, pronunciación, traducción y su estado. Regalos por palabras dominadas.
 */
export default async function WordsPage({ searchParams }: PageProps<"/palabras">) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const p = await wordProgress(profile);
  const lvParam = typeof sp.nivel === "string" ? sp.nivel : "";
  const level = (WORD_LEVELS.some((l) => l.level === lvParam) ? lvParam : WORD_LEVELS.some((l) => l.level === profile.level) ? profile.level : "A1") as WordLevel;
  const list = wordsOf(level);
  const pages = batchCount(list.length);
  // Lote por defecto: el primero que aún tiene palabras nuevas.
  const firstOpen = Array.from({ length: pages }, (_, i) => i + 1).find((n) => batchSlice(list, n).some((w) => p.stateOf(w) === "new")) ?? 1;
  const lote = Math.min(pages, Math.max(1, Number(sp.lote) || firstOpen));
  const words = batchSlice(list, lote);
  const lv = p.levels.find((l) => l.level === level)!;
  const fresh = words.filter((w) => p.stateOf(w) === "new").length;
  const next = nextGift(p.mastered);
  const href = (patch: Record<string, string | number>) => {
    const u = new URLSearchParams({ nivel: level, lote: String(lote), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/palabras?${u}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader art="vocabulario" title="Vocabulario esencial">
        <p className="max-w-prose text-muted">Las palabras más usadas del inglés, de la más común a la menos, en lotes de {BATCH}. Escucha cada una, mira su imagen o su ejemplo y estúdiala: entra en tu repaso como todo lo demás.</p>
      </SectionHeader>

      <section className="hero-card flex flex-col gap-3 p-5" aria-labelledby="mis-palabras">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="mis-palabras" className="eyebrow">
              Tus palabras
            </h2>
            <p className="font-display text-3xl font-extrabold">
              {p.mastered.toLocaleString("es-MX")} <span className="text-lg font-bold text-muted">dominadas</span>
            </p>
            <p className="text-sm font-bold text-muted">{p.learning.toLocaleString("es-MX")} aprendiendo · dominada = la recuerdas sin fallar por 3 semanas o más</p>
          </div>
          <Link href="/repaso?solo=palabras&ver=todo" className="btn btn-ghost h-11 min-h-11">
            <RotateCcw size={18} aria-hidden /> Repasar mis palabras
          </Link>
        </div>
        {next && (
          <div>
            <Bar value={p.mastered} max={next.n} label={`Progreso al regalo de ${next.n} palabras`} className="h-2.5" />
            <p className="mt-1 text-xs font-bold text-muted">
              Próximo regalo a las {next.n.toLocaleString("es-MX")}: +{next.gems} gemas{"chest" in next ? " y un cofre" : ""}
            </p>
          </div>
        )}
        <WordGifts gifts={p.gifts} />
      </section>

      <nav aria-label="Nivel" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {p.levels.map((l) => (
          <Link key={l.level} href={`/palabras?nivel=${l.level}`} aria-current={l.level === level ? "page" : undefined} className={`words-level ${l.level === level ? "is-on" : ""}`}>
            <b className="font-display text-xl">{l.level}</b>
            <span className="text-[0.7rem] font-bold leading-tight text-muted">{l.range}</span>
            <Bar value={l.mastered + l.learning * 0.4} max={l.total} label={`Avance en ${l.level}`} className="mt-1 h-1.5 w-full" />
          </Link>
        ))}
      </nav>

      <section className="flex flex-col gap-4" aria-labelledby="lote">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="lote" className="text-xl font-black">
              {level} · Lote {lote} de {pages}
            </h2>
            <p className="text-sm text-muted">
              {lv.label}: {lv.mastered} dominadas y {lv.learning} aprendiendo de {lv.total.toLocaleString("es-MX")}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={href({ lote: Math.max(1, lote - 1) })} aria-disabled={lote === 1} className={`btn btn-ghost h-11 min-h-11 w-11 !p-0 ${lote === 1 ? "pointer-events-none opacity-40" : ""}`} aria-label="Lote anterior">
              <ChevronLeft size={20} aria-hidden />
            </Link>
            <Link href={href({ lote: Math.min(pages, lote + 1) })} aria-disabled={lote === pages} className={`btn btn-ghost h-11 min-h-11 w-11 !p-0 ${lote === pages ? "pointer-events-none opacity-40" : ""}`} aria-label="Lote siguiente">
              <ChevronRight size={20} aria-hidden />
            </Link>
          </div>
        </div>

        {fresh > 0 ? (
          <div className="flex flex-col gap-1">
            <Link href={`/sesion?palabras=${level}-${lote}&min=15`} className="btn btn-primary self-start">
              <Play size={18} fill="currentColor" aria-hidden /> Estudiar {Math.min(fresh, WORDS_PER_SESSION)} palabras nuevas
            </Link>
            <p className="text-xs font-bold text-muted">
              {fresh > WORDS_PER_SESSION ? `Quedan ${fresh} por aprender en este lote; cada sesión enseña hasta ${WORDS_PER_SESSION}.` : `Son las ${fresh} que te faltan de este lote.`}
            </p>
          </div>
        ) : (
          <p className="rounded-[var(--r-md)] bg-good-soft px-3 py-2 text-sm font-bold text-good">Ya tienes todas las palabras de este lote en tu repaso. ¡Sigue con el siguiente!</p>
        )}

        <ul className="words-grid">
          {words.map((w) => {
            const st = p.stateOf(w);
            return (
              <li key={w.id} className={`word-card ${STATE[st].cls}`}>
                <Link href={`/biblioteca/${w.studyId}`} className="word-card-link" aria-label={`${w.term}: ${w.es}. ${STATE[st].label}`}>
                  {w.img ? (
                    // eslint-disable-next-line @next/next/no-img-element -- ilustración de la palabra
                    <img src={w.img} alt="" width={56} height={56} loading="lazy" className="word-img" />
                  ) : w.art ? (
                    <span className="word-art" aria-hidden>
                      {w.art}
                    </span>
                  ) : (
                    w.ex && (
                      <span className="word-ex" lang="en" aria-hidden>
                        “{w.ex.en}”
                      </span>
                    )
                  )}
                  <b className="block font-display text-lg leading-tight" lang="en">
                    {w.term}
                  </b>
                  {w.ipa && <span className="block text-xs text-muted">{w.ipa}</span>}
                  <span className="mt-0.5 block text-sm font-bold">{w.es}</span>
                  <span className="word-state">
                    #{w.rank.toLocaleString("es-MX")} · {STATE[st].label}
                  </span>
                </Link>
                <AudioButton text={w.term} size="sm" label={`Escuchar ${w.term}`} className="word-audio" />
              </li>
            );
          })}
        </ul>

        {/* Navegación compacta: primero, último y los cercanos al actual, más un selector para saltar a cualquiera. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Lotes" className="flex flex-wrap items-center gap-1.5">
            {windowOf(lote, pages).map((n, i) =>
              n === 0 ? (
                <span key={`g${i}`} className="px-1 text-sm font-black text-muted" aria-hidden>
                  …
                </span>
              ) : (
                <Link key={n} href={href({ lote: n })} aria-current={n === lote ? "page" : undefined} aria-label={`Lote ${n}`} className={`chip-btn h-9 min-w-9 justify-center !px-2 text-xs ${n === lote ? "is-on" : ""}`}>
                  {n}
                </Link>
              ),
            )}
          </nav>
          <form action="/palabras" className="flex items-center gap-2">
            <input type="hidden" name="nivel" value={level} />
            <label htmlFor="ir-lote" className="text-sm font-bold text-muted">
              Ir al lote
            </label>
            <select id="ir-lote" name="lote" defaultValue={lote} className="h-10 rounded-[var(--r-sm)] border border-line bg-surface px-2 font-bold">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} · palabras {((n - 1) * BATCH + 1).toLocaleString("es-MX")}–{Math.min(n * BATCH, list.length).toLocaleString("es-MX")}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-ghost h-10 min-h-10 px-3 text-sm">
              Ir
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
