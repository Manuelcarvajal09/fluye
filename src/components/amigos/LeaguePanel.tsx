import Link from "next/link";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { LEAGUES } from "@/lib/league-rules";
import { Mascot } from "../Mascot";
import { EmptyArt } from "../ux/EmptyArt";
import { LeagueBadge } from "./LeagueBadge";
import { LeaguePromo } from "./LeaguePromo";

export type LeagueEntry = { name: string; species: string; wear: string[]; xp: number; me: boolean; friend: boolean; zone: "up" | "stay" | "down" };
export type LeagueData = {
  tier: number;
  name: string;
  week: string;
  endsAt: string;
  entries: LeagueEntry[];
  groupNo?: number;
  groupsInTier?: number;
  last: { tier: number; result: "up" | "stay" | "down"; rank: number | null; size: number | null; gems: number; seen: boolean; week: string } | null;
};

/** Tinte del fondo que acompaña la insignia de cada liga. */
export const LEAGUE_TINT = ["#b08a5a", "#6aa84f", "#3d9a5b", "#c8541f", "#2f6f5e", "#5aa9d6", "#8a6cf0", "#d4a017"];

function daysLeft(endsAt: string) {
  const end = Date.parse(`${endsAt}T23:59:59-07:00`);
  const d = Math.ceil((end - Date.now()) / 86_400_000);
  return d <= 0 ? "Termina hoy" : d === 1 ? "Termina mañana" : `Quedan ${d} días`;
}

/**
 * Liga semanal, como una pantalla propia: arriba la liga y la franja de las 8 insignias (dónde estás en la escalera);
 * abajo la tabla del grupo, partida por las líneas «Zona de ascenso» y «Zona de descenso» en vez de una etiqueta por fila.
 * Las reglas completas quedan plegadas: se leen una vez, no cada semana.
 */
export function LeaguePanel({ league }: { league: LeagueData }) {
  const last = league.last;
  const alone = league.entries.length <= 1;
  const firstDown = league.entries.findIndex((e) => e.zone === "down");
  const lastUp = league.entries.map((e) => e.zone).lastIndexOf("up");
  return (
    <section className="league" aria-labelledby="league-h">
      <header className="league-head">
        <div className="flex items-center gap-3">
          <span className="grid h-16 w-16 shrink-0 place-items-center">
            {last?.result === "up" && !last.seen && last.tier + 1 === league.tier ? <LeaguePromo from={last.tier} size={64} /> : <LeagueBadge tier={league.tier} size={64} />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="league-h" className="font-display text-2xl font-black">
              Liga {league.name}
            </h2>
            <p className="text-xs font-black uppercase tracking-wide text-muted">
              {daysLeft(league.endsAt)}
              {league.groupsInTier && league.groupsInTier > 1 ? ` · Grupo ${league.groupNo} de ${league.groupsInTier}` : ""}
            </p>
          </div>
        </div>
        {/* La escalera: las ligas que ya pisaste a color, la tuya grande, las que faltan en gris. */}
        <ol className="league-ladder" aria-label={`Liga ${league.tier + 1} de ${LEAGUES.length}`}>
          {LEAGUES.map((name, t) => (
            <li key={name} className={t === league.tier ? "is-here" : t > league.tier ? "is-locked" : ""} title={`Liga ${name}`}>
              <LeagueBadge tier={t} size={t === league.tier ? 46 : 32} />
            </li>
          ))}
        </ol>
      </header>

      {last && (
        <p className={`rounded-[var(--r-md)] px-3 py-2 text-sm font-bold ${last.result === "up" ? "bg-good-soft text-good" : last.result === "down" ? "bg-bad-soft text-bad" : "bg-surface-2"}`}>
          La semana pasada {last.result === "up" ? `subiste de ${LEAGUES[last.tier]} a ${league.name} (+${last.gems} gemas)` : last.result === "down" ? `bajaste de ${LEAGUES[last.tier]} a ${league.name}` : `te mantuviste en ${league.name}`}
          {last.rank && last.size && last.size > 1 ? ` · quedaste ${last.rank}.º de ${last.size}` : ""}.
        </p>
      )}

      {alone ? (
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <EmptyArt kind="vacio-amigos" mood="sleep" />
          <p className="max-w-sm font-bold text-muted">Por ahora no hay nadie más en tu grupo. Completa una lección y comparte tu código de amistad para competir esta semana.</p>
        </div>
      ) : (
        <ol className="league-table">
          {league.entries.map((r, i) => (
            <li key={`${r.name}-${i}`} className="contents">
              {i === firstDown && i > 0 && (
                <p className="league-zone is-down" aria-hidden>
                  <ChevronDown size={16} strokeWidth={3} /> Zona de descenso <ChevronDown size={16} strokeWidth={3} />
                </p>
              )}
              <div className={`league-row ${r.me ? "is-me" : ""}`} aria-current={r.me ? "true" : undefined}>
                <span className={`league-rank ${i < 3 ? `is-top${i + 1}` : ""}`}>{i + 1}</span>
                <Mascot species={r.species} wear={r.wear} size={46} decorative />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-black">{r.me ? `${r.name} (tú)` : r.name}</span>
                  {r.friend && !r.me && <span className="text-xs font-bold text-muted">Amistad</span>}
                </span>
                <span className="font-black tabular-nums text-muted">{r.xp} XP</span>
                <span className="sr-only">{r.zone === "up" ? ", sube" : r.zone === "down" ? ", baja" : ", se mantiene"}</span>
              </div>
              {i === lastUp && i < league.entries.length - 1 && (
                <p className="league-zone is-up" aria-hidden>
                  <ChevronUp size={16} strokeWidth={3} /> Zona de ascenso <ChevronUp size={16} strokeWidth={3} />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      <details className="expand text-sm text-muted">
        <summary className="font-bold">¿Cómo funciona la liga?</summary>
        <p className="mt-2">
          Cada domingo se cierra la semana. Con 5 o más activos sube el 30 % de arriba y baja el 20 % de abajo; con menos, sube quien pase el mínimo de XP de la liga. Sin estudiar en toda la semana, bajas. Subir da gemas.
        </p>
      </details>
      <Link href="/ligas" className="flex items-center justify-between gap-2 rounded-[var(--r-md)] px-1 py-1 text-sm font-black text-brand-ink hover:underline">
        Ver todas las ligas y tu historial <ChevronRight size={18} aria-hidden />
      </Link>
    </section>
  );
}
