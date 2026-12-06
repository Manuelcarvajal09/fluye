import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProfile } from "@/lib/user";
import { fmtInterval } from "@/lib/srs";
import { fold, isMine, searchMine } from "@/lib/user-cards";
import { SectionHeader } from "@/components/ux/SectionHeader";
import { TypeChip } from "@/components/ui";
import { CardActions, NewCardForm } from "@/components/review/CardBrowser";

export const metadata = { title: "Buscar tarjetas" };

const FILTERS = [
  { id: "", label: "Todas" },
  { id: "vencidas", label: "Vencidas" },
  { id: "mias", label: "Mis tarjetas" },
  { id: "pausa", label: "En pausa" },
] as const;
const LIMIT = 80;

/**
 * Buscador del Repaso, como el de Anki: encuentra cualquier tarjeta tuya por inglés o español, mira cuándo vuelve,
 * cuántas veces la repasaste y fallaste, pausa o reanuda, y crea o edita tus propias tarjetas.
 */
export default async function BrowseCards({ searchParams }: PageProps<"/repaso/buscar">) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const filter = typeof sp.filtro === "string" && FILTERS.some((f) => f.id === sp.filtro) ? sp.filtro : "";
  const now = new Date();

  const { hits, own } = await searchMine(profile.userId, q);
  const ids = hits.map((h) => h.item.id);
  const rows = ids.length
    ? await db()
        .select({ itemId: schema.cards.itemId, due: schema.cards.due, reps: schema.cards.reps, lapses: schema.cards.lapses, suspended: schema.cards.suspended })
        .from(schema.cards)
        .where(and(eq(schema.cards.userId, profile.userId), inArray(schema.cards.itemId, ids)))
    : [];
  // Una fila por entrada: sus 4 modalidades juntas (la próxima que vence, repasos y fallos sumados).
  const agg = new Map<string, { due: Date | null; reps: number; lapses: number; paused: boolean }>();
  for (const r of rows) {
    const a = agg.get(r.itemId) ?? { due: null, reps: 0, lapses: 0, paused: true };
    a.reps += r.reps;
    a.lapses += r.lapses;
    if (!r.suspended) {
      a.paused = false;
      if (!a.due || r.due < a.due) a.due = r.due;
    }
    agg.set(r.itemId, a);
  }
  const list = hits
    .map((h) => ({ ...h, s: agg.get(h.item.id) }))
    .filter(({ item, s }) => s && (filter === "mias" ? isMine(item.id) : filter === "pausa" ? s.paused : filter === "vencidas" ? !s.paused && s.due! <= now : true))
    .sort((a, b) => b.score - a.score || (a.s!.due?.getTime() ?? Infinity) - (b.s!.due?.getTime() ?? Infinity));
  const shown = list.slice(0, LIMIT);

  const link = (patch: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, filtro: filter, ...patch })) if (v) u.set(k, v);
    return `/repaso/buscar${u.size ? `?${u}` : ""}`;
  };
  const reviewHref = `/repaso?ver=todo${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/repaso" className="flex items-center gap-1 self-start font-bold text-muted hover:text-text">
        <ArrowLeft size={18} aria-hidden /> Repaso
      </Link>
      <SectionHeader compact art="repaso" title="Buscar tarjetas">
        <p className="text-muted">Encuentra cualquier tarjeta por inglés o español, mira cuándo vuelve y crea las tuyas.</p>
      </SectionHeader>

      <form role="search" action="/repaso/buscar" className="flex gap-2">
        {filter && <input type="hidden" name="filtro" value={filter} />}
        <label className="relative flex-1">
          <span className="sr-only">Buscar en tus tarjetas</span>
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input name="q" type="search" defaultValue={q} placeholder="in fact, de hecho, rent…" className="input min-h-12 w-full !pl-10" autoComplete="off" enterKeyHint="search" />
        </label>
        <button type="submit" className="btn btn-primary">
          Buscar
        </button>
      </form>

      <nav aria-label="Filtrar" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f.id} href={link({ filtro: f.id })} aria-current={filter === f.id ? "page" : undefined} className={`chip-btn ${filter === f.id ? "is-on" : ""}`}>
            {f.label}
            {f.id === "mias" && own.size > 0 && <span className="count">{own.size}</span>}
          </Link>
        ))}
      </nav>

      <NewCardForm />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-muted" aria-live="polite">
          {list.length === 0 ? (q ? `Nada con «${q}» en tus tarjetas.` : "Aún no tienes tarjetas con este filtro.") : `${list.length} ${list.length === 1 ? "tarjeta" : "tarjetas"}${list.length > LIMIT ? ` · mostramos ${LIMIT}` : ""}`}
        </p>
        {list.some((x) => !x.s!.paused) && (
          <Link href={reviewHref} className="btn btn-ghost h-10 min-h-10">
            Repasar {q ? "estas" : "todo"}
          </Link>
        )}
      </div>

      {shown.length > 0 && (
        <ul className="row-list">
          {shown.map(({ item, s }) => {
            const mine = isMine(item.id);
            const due = s!.paused ? "En pausa" : s!.due! <= now ? "Toca hoy" : `Vuelve en ${fmtInterval(s!.due!.getTime() - now.getTime())}`;
            const r = mine ? own.get(item.id) : undefined;
            return (
              <li key={item.id} className="row !items-start">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    {mine ? (
                      <b className="font-black leading-snug" lang="en">
                        {item.term}
                      </b>
                    ) : (
                      <Link href={`/biblioteca/${item.id}`} className="font-black leading-snug hover:underline" lang="en">
                        {item.term}
                      </Link>
                    )}
                    <TypeChip type={item.type} />
                  </span>
                  <span className="text-sm text-muted">{item.es}</span>
                  <span className={`text-xs font-bold ${s!.paused ? "text-fire" : s!.due! <= now ? "text-brand-ink" : "text-muted"}`}>
                    {due} · {s!.reps} {s!.reps === 1 ? "repaso" : "repasos"}
                    {s!.lapses > 0 && ` · ${s!.lapses} ${s!.lapses === 1 ? "olvido" : "olvidos"}`}
                  </span>
                </span>
                <CardActions
                  id={item.id}
                  paused={s!.paused}
                  card={r ? { front: r.front, back: r.back, example: r.example, exampleEs: r.exampleEs, note: r.note } : undefined}
                />
              </li>
            );
          })}
        </ul>
      )}
      {q && fold(q).length > 0 && list.length === 0 && (
        <Link href={`/biblioteca?q=${encodeURIComponent(q)}`} className="btn btn-ghost self-start">
          Buscar «{q}» en la biblioteca
        </Link>
      )}
    </div>
  );
}
