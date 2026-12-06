import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProfile } from "@/lib/user";
import { getItem } from "@/lib/content";
import { CONNECTOR_GROUPS, CONNECTOR_IDS } from "@/lib/connectors";
import { MASTERY_DAYS } from "@/lib/srs";
import type { Cx } from "@/lib/connector-drills";
import { SectionHeader } from "@/components/ux/SectionHeader";
import { AudioButton, Highlight } from "@/components/ui";
import { ConnectorDrill } from "@/components/connectors/ConnectorDrill";

export const metadata = { title: "Conectores" };

const SPOT = { start: "Al inicio, con coma", mid: "Une dos ideas", end: "Al final de la frase" } as const;

/**
 * Conectores: las ~110 palabras que unen ideas en el inglés de EE. UU. y Canadá (and, but, so, on top of that,
 * then again, in fact…), por función y de más a menos frecuentes. Cada uno es una tarjeta de tus repasos.
 */
export default async function ConnectorsPage() {
  const profile = await requireProfile();
  const ids = [...CONNECTOR_IDS];
  const rows = await db()
    .select({ itemId: schema.cards.itemId, stability: schema.cards.stability })
    .from(schema.cards)
    .where(and(eq(schema.cards.userId, profile.userId), inArray(schema.cards.itemId, ids)));
  // Fuerza de cada conector: la estabilidad de su modalidad más débil (lo que más se te olvidaría).
  const strength: Record<string, number> = {};
  for (const r of rows) strength[r.itemId] = Math.min(strength[r.itemId] ?? Infinity, r.stability);
  const learning = Object.keys(strength).length;
  const mastered = Object.values(strength).filter((s) => s >= MASTERY_DAYS).length;

  const all: Cx[] = [];
  for (const g of CONNECTOR_GROUPS)
    for (const e of g.entries) {
      const it = getItem(e.id);
      if (it) all.push({ id: it.id, term: it.term, es: it.es, alt: e.alt, note: it.note, level: it.level, group: { id: g.id, label: g.label, short: g.short, color: g.color }, ex: it.ex.map((x) => ({ en: x.en, es: x.es })) });
    }
  const byId = new Map(all.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-6">
      <Link href="/practicar" className="flex items-center gap-1 self-start font-bold text-muted hover:text-text">
        <ArrowLeft size={18} aria-hidden /> Practicar
      </Link>
      <SectionHeader art="gramatica" title="Conectores">
        <p className="max-w-prose text-muted">
          Las {all.length} palabras que unen las ideas en el inglés de EE. UU. y Canadá, de la más usada a la menos. Con ellas entiendes cómo se arma casi cualquier conversación, serie o correo: si algo suma, contrasta, explica o concluye.
        </p>
      </SectionHeader>

      <div className="grid grid-cols-3 gap-2" aria-label="Tu avance con los conectores">
        <Stat n={learning} label="En tus repasos" />
        <Stat n={mastered} label="Dominados" />
        <Stat n={all.length - learning} label="Por aprender" />
      </div>

      <ConnectorDrill all={all} strength={strength} groups={CONNECTOR_GROUPS.map((g) => ({ id: g.id, label: g.label, short: g.short, color: g.color }))} />

      <p className="text-sm text-muted">
        De A2 a C1, tu sesión diaria ya incluye 1 o 2 conectores nuevos. Toca uno para ver sus traducciones, ejemplos y escucharlo.
      </p>

      {CONNECTOR_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`} className="flex flex-col gap-2">
          <div>
            <h2 id={`g-${g.id}`} className="flex items-center gap-2 text-xl font-black">
              <span className="h-3 w-3 rounded-full" style={{ background: g.color }} aria-hidden /> {g.label}
              <span className="text-sm font-bold text-muted">· {g.entries.length}</span>
            </h2>
            <p className="text-sm text-muted">{g.why}</p>
          </div>
          <ul className="row-list">
            {g.entries.map((e) => {
              const c = byId.get(e.id);
              if (!c) return null;
              const s = strength[c.id];
              return (
                <li key={c.id}>
                  <details className="cx-row">
                    <summary className="row">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-black leading-snug" lang="en">
                          {c.term}
                        </span>
                        <span className="truncate text-sm text-muted">{e.alt.join(" · ")}</span>
                      </span>
                      <span className={`cx-dot ${s === undefined ? "" : s >= MASTERY_DAYS ? "is-strong" : "is-learning"}`} title={s === undefined ? "Por aprender" : s >= MASTERY_DAYS ? "Dominado" : "En tus repasos"} aria-label={s === undefined ? "Por aprender" : s >= MASTERY_DAYS ? "Dominado" : "En tus repasos"} />
                      <ChevronDown size={18} className="cx-chev shrink-0 text-muted" aria-hidden />
                    </summary>
                    <div className="flex flex-col gap-3 px-4 pb-4">
                      <div className="flex items-center gap-2">
                        <AudioButton text={c.term} size="sm" label={`Escuchar «${c.term}»`} />
                        <span className="chip">{c.level}</span>
                        <span className="text-xs font-bold text-muted">{SPOT[e.spot]}</span>
                      </div>
                      {c.note && <p className="text-sm">{c.note}</p>}
                      <ul className="flex flex-col gap-2">
                        {c.ex.map((x) => (
                          <li key={x.en} className="flex items-start gap-2">
                            <AudioButton text={x.en.replace(/[[\]]/g, "")} size="sm" />
                            <span className="min-w-0 text-sm">
                              <span className="block font-bold" lang="en">
                                <Highlight text={x.en} />
                              </span>
                              <span className="block text-muted">{x.es}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="module flex flex-col items-center p-3 text-center">
      <b className="font-display text-2xl">{n}</b>
      <span className="text-xs font-bold text-muted">{label}</span>
    </div>
  );
}
