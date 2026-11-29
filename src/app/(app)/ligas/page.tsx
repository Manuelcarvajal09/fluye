import Link from "next/link";
import { ArrowLeft, ArrowUp, Crown, Trophy } from "lucide-react";
import { requireProfile } from "@/lib/user";
import { leaguesOverview } from "@/lib/league";
import { GROUP_SIZE, LEAGUES, PROMOTE_GEMS, PROMOTE_XP, STAY_XP } from "@/lib/league-rules";
import { LeagueBadge } from "@/components/amigos/LeagueBadge";
import { LEAGUE_TINT } from "@/components/amigos/LeaguePanel";

export const metadata = { title: "Ligas" };

/** Las 8 ligas: dónde estás, cuántas cuentas hay en cada una esta semana, cómo se sube y tu historial en cada nivel. */
export default async function LeaguesPage() {
  const profile = await requireProfile();
  const o = await leaguesOverview(profile);
  const totals = o.history.reduce((a, h) => ({ wins: a.wins + h.wins, ups: a.ups + h.ups }), { wins: 0, ups: 0 });
  const best = Math.max(o.tier, ...o.history.filter((h) => h.weeks > 0).map((h) => h.tier));
  return (
    <div className="flex flex-col gap-6">
      <Link href="/amigos" className="flex w-fit items-center gap-1 font-bold text-muted hover:text-text">
        <ArrowLeft size={18} aria-hidden /> Amigos
      </Link>
      <header>
        <p className="eyebrow">Competencia semanal</p>
        <h1 className="font-display text-4xl font-extrabold">Ligas</h1>
        <p className="mt-1 max-w-prose text-muted">
          Cada semana (de lunes a domingo) compites en un grupo de hasta {GROUP_SIZE} cuentas de tu misma liga. Con 5 o más activas, sube el 30 % de arriba y baja el 20 % de abajo; en grupos pequeños se sube o se baja por XP.
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3" aria-label="Tu historial">
        {[
          ["Semanas jugadas", o.weeks],
          ["Primeros puestos", totals.wins],
          ["Ascensos", totals.ups],
        ].map(([k, v]) => (
          <div key={String(k)} className="profile-stat">
            <b className="font-display text-3xl font-extrabold">{v}</b>
            <span className="text-xs font-bold text-muted">{k}</span>
          </div>
        ))}
      </section>

      <ol className="flex flex-col gap-3">
        {LEAGUES.map((name, tier) => {
          const h = o.history[tier];
          const here = tier === o.tier;
          const reached = tier <= best;
          return (
            <li key={name} className={`module flex flex-wrap items-center gap-x-4 gap-y-2 p-4 ${here ? "ring-2 ring-brand" : ""} ${reached ? "" : "opacity-70"}`} aria-current={here ? "true" : undefined}>
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl" style={{ background: `color-mix(in oklab, ${LEAGUE_TINT[tier]} 22%, transparent)` }}>
                <span className={reached ? "" : "grayscale"}>
                  <LeagueBadge tier={tier} size={58} />
                </span>
              </span>
              <span className="min-w-0 flex-1 basis-[11rem]">
                <span className="flex flex-wrap items-center gap-2">
                  <b className="font-display text-xl font-extrabold">Liga {name}</b>
                  {here && <span className="chip text-xs">Estás aquí</span>}
                  {tier === LEAGUES.length - 1 && <Crown size={16} className="text-accent" aria-label="La más alta" />}
                </span>
                <span className="block text-xs font-bold text-muted">
                  {o.counts[tier]} {o.counts[tier] === 1 ? "cuenta" : "cuentas"} esta semana
                  {tier > 0 && ` · +${PROMOTE_GEMS[tier]} gemas al llegar`}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {tier < LEAGUES.length - 1 ? `En grupo pequeño subes con ${PROMOTE_XP[tier]} XP` : "La cima: aquí ya no se sube"}
                  {tier > 0 ? ` y te mantienes con ${STAY_XP[tier]} XP.` : "; en Semilla nunca se baja."}
                </span>
              </span>
              <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2 text-xs font-bold sm:w-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0 sm:text-right">
                {h.weeks > 0 ? (
                  <>
                    <span className="flex items-center gap-1 text-text">
                      <Trophy size={14} className="text-accent" aria-hidden /> {h.wins} {h.wins === 1 ? "victoria" : "victorias"}
                    </span>
                    <span className="flex items-center gap-1 text-muted">
                      <ArrowUp size={14} aria-hidden /> {h.ups} {h.ups === 1 ? "ascenso" : "ascensos"}
                    </span>
                    <span className="text-muted">
                      {h.weeks} {h.weeks === 1 ? "semana" : "semanas"}
                      {h.best ? ` · mejor: ${h.best}.º` : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-muted">{reached ? "Aún sin semanas cerradas" : "Por desbloquear"}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
