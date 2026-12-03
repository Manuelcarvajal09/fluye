"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { AlbumPhoto } from "@/lib/journal";
import { MoodFace } from "./MoodFace";

const fmt = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("es-MX", { timeZone: "UTC", ...o });

/**
 * Álbum del mes: tus fotos como polaroids ligeramente giradas, con el día y tu frase en inglés de ese día.
 * Al tocar una se abre en grande (se pasa con las flechas o el teclado).
 */
export function PhotoAlbum({ photos, month }: { photos: AlbumPhoto[]; month: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const cur = open === null ? null : photos[open];
  const go = (d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length));

  if (!photos.length)
    return <p className="rounded-[var(--r-md)] bg-surface-2 px-4 py-3 text-sm text-muted">Aún no hay fotos este mes. Añade hasta 3 por día y aquí se irá armando tu álbum.</p>;

  return (
    <>
      <ul className="album-grid">
        {photos.map((p, i) => (
          <li key={p.id} style={{ "--r": `${((i * 37) % 7) - 3}deg`, "--i": Math.min(i, 8) } as React.CSSProperties}>
            <button type="button" className="polaroid" onClick={() => setOpen(i)} aria-label={`Foto del ${fmt(p.day, { day: "numeric", month: "long" })}`}>
              <span className="polaroid-img">
                {/* eslint-disable-next-line @next/next/no-img-element -- foto privada servida por la API */}
                <img src={`/api/journal/photo/${p.id}`} alt="" loading="lazy" />
              </span>
              <span className="polaroid-foot">
                <b>{fmt(p.day, { day: "numeric", month: "short" })}</b>
                {p.mood ? <MoodFace mood={p.mood} size={20} /> : null}
              </span>
              {p.caption && (
                <span lang="en" className="polaroid-cap">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {cur && (
        <div
          className="album-view"
          role="dialog"
          aria-modal="true"
          aria-label="Foto del diario"
          tabIndex={-1}
          ref={(el) => el?.focus()}
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(null);
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
        >
          <figure key={cur.id} className="album-big">
            {/* eslint-disable-next-line @next/next/no-img-element -- foto privada servida por la API */}
            <img src={`/api/journal/photo/${cur.id}`} alt="Foto del diario" style={{ aspectRatio: `${cur.w} / ${cur.h}` }} />
            <figcaption className="flex flex-col gap-1">
              <span className="flex items-center gap-2 font-black capitalize">
                {cur.mood ? <MoodFace mood={cur.mood} size={24} /> : null}
                {fmt(cur.day, { weekday: "long", day: "numeric", month: "long" })}
              </span>
              {cur.caption && (
                <span lang="en" className="text-sm font-semibold">
                  {cur.caption}
                </span>
              )}
              <Link href={`/diario?dia=${cur.day}&mes=${month}`} className="text-sm font-extrabold text-brand-ink underline-offset-4 hover:underline" onClick={() => setOpen(null)}>
                Abrir ese día
              </Link>
            </figcaption>
          </figure>
          <button type="button" className="album-btn is-close" onClick={() => setOpen(null)} aria-label="Cerrar">
            <X size={22} aria-hidden />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" className="album-btn is-prev" onClick={() => go(-1)} aria-label="Foto anterior">
                <ChevronLeft size={24} aria-hidden />
              </button>
              <button type="button" className="album-btn is-next" onClick={() => go(1)} aria-label="Foto siguiente">
                <ChevronRight size={24} aria-hidden />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
