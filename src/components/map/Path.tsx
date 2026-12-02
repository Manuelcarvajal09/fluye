import Link from "next/link";
import Image from "next/image";
import { Check } from "lucide-react";
import { pct, type ContentStop, type Section } from "@/lib/map-rules";
import { MapChest } from "@/components/map/MapGifts";

/** El camino de una sección de «Tu viaje»: se usa en Inicio (tu sección actual) y en el mapa completo. */
export const KIND = {
  lesson: { icon: "leccion", label: "Lección" },
  mission: { icon: "mision", label: "Misión" },
  interview: { icon: "entrevista", label: "Entrevista" },
  roleplay: { icon: "conversacion", label: "Conversación" },
  reading: { icon: "lectura", label: "Lectura" },
} as const;

type StopIcon = (typeof KIND)[ContentStop["kind"]]["icon"] | "repaso";

/** Icono de parada: color pleno en la actual; suave con palomita si está hecha; gris suave si está por hacer (tanda F). */
export function StopArt({ icon, state = "here" }: { icon: StopIcon; state?: "here" | "done" | "todo" }) {
  const src = state === "here" ? `/mapa/parada-${icon}.svg` : `/ui/mapa/parada-${icon}-${state === "done" ? "hecha" : "bloqueada"}.svg`;
  return <Image src={src} alt="" width={52} height={52} unoptimized />;
}

/**
 * Geometría del camino (en rem): cada fila mide ROW; la fila de «sigue aquí» suma espacio arriba para su globito.
 * El zigzag (WAVE) desplaza el centro de cada parada; el SVG traza una curva continua de centro a centro.
 */
const WAVE = [0.3, 3, 5, 3];
const ROW = 6.6;
const HERE_EXTRA = 1.7;
const NODE = 3.75;
const NODE_HERE = 4.25;

type Row = { key: string; x: number; here: boolean; done: boolean; h: number; extra: number };

/** Curva continua que une los centros de las paradas: verde y sólida en lo recorrido, de puntos en lo pendiente. */
function SectionPath({ rows }: { rows: Row[] }) {
  const pts: { x: number; y: number; done: boolean }[] = [];
  let y = 0;
  for (const r of rows) {
    const size = r.here ? NODE_HERE : NODE;
    pts.push({ x: r.x + size / 2, y: y + r.extra + ROW / 2, done: r.done });
    y += r.h;
  }
  const W = Math.max(...pts.map((p) => p.x)) + 3;
  const seg = (i: number) => {
    const a = pts[i];
    const b = pts[i + 1];
    const k = (b.y - a.y) * 0.55;
    return `M${a.x} ${a.y} C${a.x} ${a.y + k} ${b.x} ${b.y - k} ${b.x} ${b.y}`;
  };
  return (
    <svg className="map-svg" width={`${W}rem`} height={`${y}rem`} viewBox={`0 0 ${W} ${y}`} aria-hidden focusable="false">
      {pts.slice(0, -1).map((_, i) => (
        <path key={`t${i}`} d={seg(i)} className="map-track" />
      ))}
      {pts.slice(0, -1).map((p, i) => (p.done ? <path key={`d${i}`} d={seg(i)} className="map-trail" /> : <path key={`p${i}`} d={seg(i)} className="map-dots" />))}
    </svg>
  );
}

function StopRow({ s, row }: { s: ContentStop; row: Row }) {
  const { icon, label } = KIND[s.kind];
  return (
    <li className="map-row" style={{ height: `${row.h}rem`, paddingTop: `${row.extra}rem`, paddingLeft: `${row.x}rem` }}>
      <Link href={s.href} className="group flex h-full items-center gap-4" aria-label={`${label}: ${s.title}${s.done ? " (hecha)" : row.here ? " (sigue aquí)" : ""}`}>
        <span className={`map-node k-${s.kind} ${s.done ? "is-done" : row.here ? "is-here" : ""}`} aria-hidden>
          {row.here && (
            <span className="map-bubble">
              <Image src="/ui/mapa/banderin-aqui.webp" alt="" width={20} height={20} unoptimized className="-ml-1 inline-block align-[-4px]" /> Empieza aquí
            </span>
          )}
          <StopArt icon={icon} state={s.done ? "done" : row.here ? "here" : "todo"} />
          {s.done && (
            <span className="map-done">
              <Check size={12} strokeWidth={4} />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <b className="line-clamp-2 block leading-snug group-hover:underline">{s.title}</b>
          <span className="mt-0.5 block text-xs font-semibold text-muted">{s.sub ?? label}</span>
        </span>
      </Link>
    </li>
  );
}

/** Paradas de una sección en zigzag, con su repaso y su cofre al final. `hereId` marca la parada de «sigue aquí». */
export function SectionStops({ s, hereId }: { s: Section; hereId?: string }) {
  const hereIdx = s.stops.findIndex((st) => st.id === hereId);
  const rows: Row[] = [...s.stops.map((st, i) => ({ key: st.id, done: st.done, here: i === hereIdx })), { key: "repaso", done: s.chest.ready, here: false }, { key: "cofre", done: s.chest.claimed, here: false }].map((r, i) => ({
    ...r,
    x: WAVE[i % WAVE.length],
    extra: r.here ? HERE_EXTRA : 0,
    h: ROW + (r.here ? HERE_EXTRA : 0),
  }));
  const nStops = s.stops.length;
  return (
    <div className="map-path">
      <SectionPath rows={rows} />
      <ol className="relative">
        {s.stops.map((stop, i) => (
          <StopRow key={stop.id} s={stop} row={rows[i]} />
        ))}
        <li className="map-row" style={{ height: `${ROW}rem`, paddingLeft: `${rows[nStops].x}rem` }}>
          <Link href="/repaso" className="group flex h-full items-center gap-4">
            <span className={`map-node map-review ${s.chest.ready ? "is-done" : ""}`} aria-hidden>
              <StopArt icon="repaso" state={s.chest.ready ? "done" : "here"} />
            </span>
            <span>
              <b className="block leading-snug group-hover:underline">Repaso</b>
              <span className="mt-0.5 block text-xs font-semibold text-muted">Afianza lo que viste en esta sección</span>
            </span>
          </Link>
        </li>
        <li className="map-row flex items-center" style={{ height: `${ROW}rem`, paddingLeft: `${rows[nStops + 1].x}rem` }}>
          <MapChest section={s.id} chestId={s.chest.chestId} ready={s.chest.ready} claimed={s.chest.claimed} n={s.n} />
        </li>
      </ol>
    </div>
  );
}

/** Encabezado de sección: anillo con el avance y el número. */
export function SectionHead({ s, id }: { s: Section; id?: string }) {
  return (
    <h2 id={id} className="map-section-head">
      <span className="map-ring-mini" style={{ ["--p" as string]: pct(s.done, s.total) }} aria-hidden>
        <span>
          {s.done}/{s.total}
        </span>
      </span>
      <span className="text-lg font-black">Sección {s.n}</span>
      <span className="sr-only">
        {s.done} de {s.total} paradas hechas
      </span>
    </h2>
  );
}
