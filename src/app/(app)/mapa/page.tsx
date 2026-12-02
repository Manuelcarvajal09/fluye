import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { requireProfile } from "@/lib/user";
import { mapOf } from "@/lib/map";
import { MAP_LEVELS, nextStop, pct, type Island, type MapLevel } from "@/lib/map-rules";
import { Bar } from "@/components/ui";
import { MapTrophy } from "@/components/map/MapGifts";
import { KIND, SectionHead, SectionStops, StopArt } from "@/components/map/Path";

export const metadata = { title: "Tu viaje" };

const ISLAND_ART_ALT: Record<MapLevel, string> = {
  A1: "Un muelle de madera se adentra en el agua turquesa de una playa al amanecer.",
  A2: "Puestos de frutas y verduras con toldos de colores flanquean una plaza empedrada.",
  B1: "Un café con terraza ocupa la esquina de una calle arbolada entre edificios de oficinas.",
  B2: "Montañas rocosas y laderas de pinos rodean un lago azul verdoso.",
  C1: "Una aurora verde y violeta ilumina un claro del bosque boreal.",
  C2: "Una bandera anaranjada ondea en una cumbre nevada al amanecer.",
};

function statusOf(isl: Island, mine: number) {
  const i = MAP_LEVELS.indexOf(isl.level);
  if (isl.total > 0 && isl.done === isl.total) return { text: "Completa", cls: "bg-good-soft text-good" };
  if (i === mine) return { text: "Tu nivel", cls: "bg-brand-soft text-brand-ink" };
  if (i < mine) return { text: "Superada por tu nivel inicial · abierta", cls: "bg-surface-2 text-muted" };
  return { text: "Más adelante · abierta", cls: "bg-surface-2 text-muted" };
}

/** «Tu viaje» completo: todo el contenido, de A1 a C2, en islas por nivel y secciones con regalos. Ningún nivel se oculta. */
export default async function MapPage() {
  const profile = await requireProfile();
  const islands = await mapOf(profile.userId);
  const mine = Math.max(0, MAP_LEVELS.indexOf(profile.level as (typeof MAP_LEVELS)[number]));
  const next = nextStop(islands, profile.level);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/hoy" className="flex w-fit items-center gap-1 font-bold text-muted hover:text-text">
        <ArrowLeft size={18} aria-hidden /> Inicio
      </Link>
      <header>
        <h1 className="font-display text-4xl font-extrabold">Tu viaje</h1>
        <p className="mt-1 max-w-prose text-muted">
          Todo lo que hay en Fluye, de A1 a C2, en una isla por nivel. Cada sección mezcla lecciones, misiones, conversaciones y lecturas; al terminarla abres un cofre gratis. Puedes entrar a cualquier parada, de cualquier nivel.
        </p>
      </header>

      <nav aria-label="Niveles" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {islands.map((isl) => (
          <a key={isl.level} href={`#isla-${isl.level}`} className={`module flex flex-col gap-1 p-3 ${MAP_LEVELS.indexOf(isl.level) === mine ? "ring-2 ring-brand" : ""}`}>
            <span className="flex items-baseline justify-between">
              <b className="font-display text-xl font-extrabold">{isl.level}</b>
              <span className="text-xs font-bold text-muted">{isl.total ? `${pct(isl.done, isl.total)} %` : "—"}</span>
            </span>
            <Bar value={isl.done} max={isl.total || 1} label={`Avance en ${isl.level}`} className="h-2" />
          </a>
        ))}
      </nav>

      {next && (
        <Link href={next.stop.href} className="hero-card flex items-center gap-4 p-5">
          <span className={`map-node k-${next.stop.kind} is-here shrink-0`} aria-hidden>
            <StopArt icon={KIND[next.stop.kind].icon} />
          </span>
          <span className="min-w-0">
            <span className="eyebrow">Sigue aquí · {next.island}</span>
            <b className="block text-lg leading-tight">{next.stop.title}</b>
            <span className="block text-sm text-muted">{next.stop.sub}</span>
          </span>
        </Link>
      )}

      {islands.map((isl) => {
        const st = statusOf(isl, mine);
        const isMine = MAP_LEVELS.indexOf(isl.level) === mine;
        return (
          <details key={isl.level} id={`isla-${isl.level}`} className={`map-island module overflow-hidden`} open={isMine || undefined}>
            <summary className="flex cursor-pointer list-none flex-col focus-visible:-outline-offset-2">
              <Image src={isl.total > 0 && isl.done >= isl.total ? `/ui/mapa/isla-${isl.level.toLowerCase()}-completada.webp` : `/mapa/isla-${isl.level.toLowerCase()}.webp`} alt={isl.total > 0 && isl.done >= isl.total ? `Isla ${isl.level} completada: ${ISLAND_ART_ALT[isl.level]}` : ISLAND_ART_ALT[isl.level]} width={1500} height={500} unoptimized className="block h-auto w-full" />
              <span className="flex flex-col gap-2.5 p-5">
                <span className="flex flex-wrap items-center gap-2">
                  <b className="font-display text-3xl font-extrabold">{isl.level}</b>
                  <span className="text-lg font-black">{isl.name}</span>
                  <ChevronDown size={20} className="map-chev ml-auto text-muted" aria-hidden />
                </span>
                <span className={`chip w-fit text-xs ${st.cls}`}>{st.text}</span>
                <Bar value={isl.done} max={isl.total || 1} label={`Paradas hechas en ${isl.level}`} />
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  <span>
                    <b className="text-text">{isl.done}</b> de {isl.total} paradas ({pct(isl.done, isl.total)} %)
                  </span>
                  <span>
                    <b className="text-text">{isl.words.known}</b> de {isl.words.total} expresiones {isl.level} en tus tarjetas
                  </span>
                </span>
              </span>
            </summary>
            <div className="flex flex-col gap-6 border-t border-line p-5">
              {isl.sections.length === 0 && <p className="text-muted">Todavía no hay lecciones de este nivel. Cuando las agreguemos aparecerán aquí; mientras, tus expresiones {isl.level} sí cuentan arriba.</p>}
              {isl.sections.map((s) => (
                <section key={s.id} aria-labelledby={`sec-${s.id}`} className="flex flex-col gap-3">
                  <Image src="/ui/mapa/separador-seccion.webp" alt="" width={512} height={128} unoptimized className="mx-auto -mb-2 h-auto w-40 opacity-90" />
                  <SectionHead s={s} id={`sec-${s.id}`} />
                  <SectionStops s={s} hereId={next?.stop.id} />
                </section>
              ))}
              {isl.total > 0 && <MapTrophy level={isl.level} gems={isl.trophy.gems} ready={isl.trophy.ready} claimed={isl.trophy.claimed} name={isl.name} />}
            </div>
          </details>
        );
      })}
    </div>
  );
}
