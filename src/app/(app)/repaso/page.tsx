import Link from "next/link";
import { and, asc, desc, eq, gt, gte, inArray, like, lte, or, sql } from "drizzle-orm";
import { WORD_CURATED_IDS } from "@/lib/words";
import { db, schema } from "@/db";
import { requireProfile, settingsOf } from "@/lib/user";
import { getItem } from "@/lib/content";
import { previewLabels, fmtInterval } from "@/lib/srs";
import { collectionOf, collectionsOf } from "@/lib/collections";
import { FlashReview, type Flash } from "@/components/FlashReview";
import { EmptyArt } from "@/components/ux/EmptyArt";
import type { Mode } from "@/lib/types";
import { SectionHeader } from "@/components/ux/SectionHeader";
import { Search } from "lucide-react";
import { isMine, myCards, searchMine, toItem } from "@/lib/user-cards";

export const metadata = { title: "Repaso" };

const MODES: { id: Mode | ""; label: string }[] = [
  { id: "", label: "Todo" },
  { id: "recog", label: "Reconocer" },
  { id: "prod", label: "Producir" },
  { id: "listen", label: "Escuchar" },
  { id: "speak", label: "Hablar" },
];

/** Repaso manual tipo Anki: filtra por colección y modalidad, y permite adelantar tarjetas que aún no vencen. */
export default async function Review({ searchParams }: PageProps<"/repaso">) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const mode = (["recog", "prod", "listen", "speak"].includes(str("modo")) ? str("modo") : "") as Mode | "";
  // Vista: pendientes (lo vencido), nuevas (lo aprendido en 7 días aunque aún no venza) o todo (lo más débil primero).
  // «adelantar=1» (enlaces viejos) equivale a «todo».
  const view = (["nuevas", "todo"].includes(str("ver")) ? str("ver") : str("adelantar") === "1" ? "todo" : "pendientes") as "pendientes" | "nuevas" | "todo";
  const [col, cols] = await Promise.all([str("coleccion") ? collectionOf(profile.userId, str("coleccion")) : null, collectionsOf(profile.userId)]);
  const onlyWords = str("solo") === "palabras";
  // «q»: repasar solo lo que encontraste en el buscador.
  const q = str("q").slice(0, 80);
  const qIds = q ? (await searchMine(profile.userId, q)).hits.map((h) => h.item.id) : null;
  const now = new Date();
  const retention = settingsOf(profile).retention;
  const base = and(
    eq(schema.cards.userId, profile.userId),
    eq(schema.cards.suspended, 0),
    ...(mode ? [eq(schema.cards.mode, mode)] : []),
    ...(col ? [inArray(schema.cards.itemId, col.items.length ? col.items : ["-"])] : []),
    // «Solo palabras»: el vocabulario esencial (catálogo de frecuencia), sin frases ni phrasal verbs.
    ...(onlyWords ? [or(like(schema.cards.itemId, "lex-%"), inArray(schema.cards.itemId, WORD_CURATED_IDS))!] : []),
    ...(qIds ? [inArray(schema.cards.itemId, qIds.length ? qIds : ["-"])] : []),
  );
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const where = view === "pendientes" ? and(base, lte(schema.cards.due, now)) : view === "nuevas" ? and(base, gte(schema.cards.createdAt, weekAgo)) : base;
  const order = view === "pendientes" ? [asc(schema.cards.due)] : view === "nuevas" ? [desc(schema.cards.createdAt), asc(schema.cards.stability)] : [asc(schema.cards.stability), asc(schema.cards.due)];
  const n = sql<number>`count(*)::int`;
  const [due, [cDue], [cNew], [cAll]] = await Promise.all([
    db().select().from(schema.cards).where(where).orderBy(...order).limit(60),
    db().select({ n }).from(schema.cards).where(and(base, lte(schema.cards.due, now))),
    db().select({ n }).from(schema.cards).where(and(base, gte(schema.cards.createdAt, weekAgo))),
    db().select({ n }).from(schema.cards).where(base),
  ]);
  const counts = { pendientes: cDue?.n ?? 0, nuevas: cNew?.n ?? 0, todo: cAll?.n ?? 0 };

  const own = new Map((await myCards(profile.userId, [...new Set(due.map((c) => c.itemId).filter(isMine))])).map((r) => [r.id, toItem(r)]));
  const cards: Flash[] = [];
  for (const c of due) {
    const item = getItem(c.itemId) ?? own.get(c.itemId);
    if (!item) continue;
    const ex = item.ex[(c.reps + c.itemId.length) % item.ex.length];
    cards.push({ item, mode: c.mode as Mode, ex, intervals: await previewLabels(c.fsrs, now, retention) });
  }
  const link = (patch: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ coleccion: col?.id ?? "", modo: mode, ver: view === "pendientes" ? "" : view, solo: onlyWords ? "palabras" : "", q, ...patch })) if (v) u.set(k, v);
    return `/repaso${u.size ? `?${u}` : ""}`;
  };

  const VIEWS = [
    { id: "pendientes", label: "Pendientes", hint: "Lo que toca hoy según FSRS" },
    { id: "nuevas", label: "Lo nuevo", hint: "Lo aprendido estos 7 días" },
    { id: "todo", label: "Todo", hint: "Todo lo que has estudiado, lo más débil primero" },
  ] as const;
  const filters = (
    <div className="flex flex-col gap-3">
      <nav aria-label="Qué repasar" className="grid grid-cols-3 gap-2">
        {VIEWS.map((v) => (
          <Link key={v.id} href={link({ ver: v.id === "pendientes" ? "" : v.id })} aria-current={view === v.id ? "page" : undefined} title={v.hint} className={`chip-btn flex-col !items-center !gap-0 !py-2 text-center ${view === v.id ? "is-on" : ""}`}>
            <b className="font-display text-xl">{counts[v.id]}</b>
            <span className="text-xs">{v.label}</span>
          </Link>
        ))}
      </nav>
      <nav aria-label="Modalidad" className="seg self-start">
        {MODES.map((m) => (
          <Link key={m.id} href={link({ modo: m.id })} aria-current={mode === m.id ? "page" : undefined} className="grid place-items-center">
            {m.label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
        <Link href={`/repaso/buscar${q ? `?q=${encodeURIComponent(q)}` : ""}`} className="chip-btn">
          <Search size={16} aria-hidden /> {q ? `«${q}»` : "Buscar y crear tarjetas"}
        </Link>
        {q && (
          <Link href={link({ q: "" })} className="chip-btn is-on" aria-label={`Quitar la búsqueda «${q}»`}>
            Quitar búsqueda ×
          </Link>
        )}
        <Link href={link({ coleccion: "", solo: "" })} className={`chip-btn ${!col && !onlyWords ? "is-on" : ""}`}>
          Todas mis tarjetas
        </Link>
        <Link href={link({ coleccion: "", solo: "palabras" })} className={`chip-btn ${onlyWords ? "is-on" : ""}`} aria-current={onlyWords ? "true" : undefined}>
          Solo palabras
        </Link>
        {cols.map((c) => (
          <Link key={c.id} href={link({ coleccion: c.id })} className={`chip-btn ${col?.id === c.id ? "is-on" : ""}`}>
            {c.name}
            {c.due > 0 && <span className="count">{c.due}</span>}
          </Link>
        ))}
      </div>
    </div>
  );

  if (!cards.length) {
    const [next] = await db().select({ due: schema.cards.due }).from(schema.cards).where(and(base, gt(schema.cards.due, now))).orderBy(asc(schema.cards.due)).limit(1);
    return (
      <div className="flex flex-col gap-6">
        <SectionHeader art="repaso" title="Repaso" />
        {/* Primero el mensaje y la acción; los filtros quedan debajo (con todo al día no son lo importante). */}
        <div className="empty-state">
          <EmptyArt kind={col && !col.items.length ? "vacio-colecciones" : "vacio-repasos"} mood={col && !col.items.length ? "think" : "cheer"} />
          <h2 className="font-display text-2xl font-extrabold">{col && !col.items.length ? "Esta colección está vacía" : "Aquí estás al día"}</h2>
          <p className="max-w-sm text-muted">
            {next ? `La siguiente tarjeta de este filtro vence en ${fmtInterval(next.due.getTime() - now.getTime())}. Mientras, puedes repasar lo nuevo o todo lo que ya estudiaste.` : col ? "Aún no activas entradas de esta colección. Estúdiala para crear sus tarjetas." : onlyWords ? "Aún no estudias palabras del vocabulario esencial. Empieza por un lote." : "Todavía no tienes tarjetas con este filtro."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {view === "pendientes" && counts.nuevas > 0 && (
              <Link href={link({ ver: "nuevas" })} className="btn btn-primary">
                Repasar lo nuevo ({counts.nuevas})
              </Link>
            )}
            {view !== "todo" && counts.todo > 0 && (
              <Link href={link({ ver: "todo" })} className={counts.nuevas > 0 && view === "pendientes" ? "btn btn-ghost" : "btn btn-primary"}>
                Repasar todo ({counts.todo})
              </Link>
            )}
            {col && (
              <Link href={`/sesion?coleccion=${col.id}`} className="btn btn-primary">
                Estudiar «{col.name}»
              </Link>
            )}
            <Link href={col ? `/biblioteca/colecciones/${col.id}` : onlyWords ? "/palabras" : "/biblioteca"} className="btn btn-ghost">
              {col ? "Ver la colección" : onlyWords ? "Ir al vocabulario esencial" : "Ir a la biblioteca"}
            </Link>
          </div>
        </div>
        {filters}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeader compact art="repaso" title={`Repaso${col ? ` · ${col.name}` : ""}`}>
        <p className="text-muted">
          Intenta recordar, voltea y califica con honestidad. Cada botón muestra en cuánto volverá la tarjeta. {cards.length} {cards.length === 1 ? "tarjeta" : "tarjetas"}
          {view === "nuevas" ? " de lo aprendido estos 7 días" : view === "todo" ? " (lo más débil primero; mostramos hasta 60)" : " pendientes"}.
        </p>
      </SectionHeader>
      {filters}
      <FlashReview cards={cards} />
    </div>
  );
}
