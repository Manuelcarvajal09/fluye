import Link from "next/link";
import { Check, ChevronRight, Moon, Sun, Sunset } from "lucide-react";
import { WEEK_THEMES, type dayPlan } from "@/lib/study-plan";

type Plan = ReturnType<typeof dayPlan>;
const WHEN = { mañana: Sun, noche: Moon, cierre: Sunset } as const;
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza en lunes
const INITIAL = ["D", "L", "M", "M", "J", "V", "S"];

/**
 * «Tu plan de hoy»: no es una lista de instrucciones, es un camino corto que se va palomeando solo.
 * El paso que toca se ve resaltado y es el único botón; debajo, la semana con el tema de cada día.
 */
export function PlanCard({ plan, weekday }: { plan: Plan; weekday: number }) {
  const { steps, next, done, theme, restUntilNight } = plan;
  return (
    <section aria-labelledby="plan-hoy" className="module plan-card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="plan-hoy" className="text-lg font-black">
          Tu plan de hoy
        </h2>
        <span className="text-sm font-black tabular-nums text-muted" aria-label={`${done} de ${steps.length} hechos`}>
          {done}/{steps.length}
        </span>
      </div>
      <p className="-mt-2 text-sm text-muted">
        Hoy toca <b className="text-ink">{theme.short}</b>. {theme.why}
      </p>

      <ol className="plan-steps">
        {steps.map((s) => {
          const Ico = WHEN[s.when];
          const isNext = next?.id === s.id;
          return (
            <li key={s.id} className={`plan-step ${s.done ? "is-done" : ""} ${isNext ? "is-next" : ""}`}>
              <Link href={s.href} className="plan-step-link" aria-current={isNext ? "step" : undefined}>
                <span className="plan-dot" aria-hidden>
                  {s.done ? <Check size={16} strokeWidth={4} /> : <Ico size={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold leading-tight">{s.label}</span>
                  <span className="block text-xs text-muted">
                    {s.done ? "Hecho" : s.hint}
                  </span>
                </span>
                {isNext && <ChevronRight size={20} aria-hidden className="shrink-0" />}
              </Link>
            </li>
          );
        })}
      </ol>

      {!next ? (
        <p className="plan-note">¡Día completo! Mañana te toca {WEEK_THEMES[(weekday + 1) % 7].short.toLowerCase()}.</p>
      ) : restUntilNight ? (
        <p className="plan-note">Ya hiciste tu parada. Lo demás déjalo para la noche: repasar unas horas después ayuda a recordar.</p>
      ) : null}

      <ul className="plan-week" aria-label="Tema de cada día">
        {ORDER.map((d) => (
          <li key={d} className={d === weekday ? "is-today" : ""} aria-current={d === weekday ? "date" : undefined}>
            <b>{INITIAL[d]}</b>
            <span title={WEEK_THEMES[d].short}>{WEEK_THEMES[d].tag}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
