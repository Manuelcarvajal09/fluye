"use client";
import { useEffect, useState } from "react";
import { LEAGUES } from "@/lib/league-rules";
import { LeagueBadge } from "./LeagueBadge";

/**
 * Ascenso de liga (arte de Codex, tanda G): la insignia anterior gira y se transforma en la nueva en 6 fotogramas.
 * Se reproduce una vez al montar; con «menos movimiento» muestra directamente la insignia nueva.
 */
export function LeaguePromo({ from, size = 54 }: { from: number; size?: number }) {
  const to = from + 1;
  const [f, setF] = useState(1);
  const key = `ascenso-${LEAGUES[from]?.toLowerCase()}-${LEAGUES[to]?.toLowerCase()}`;
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced";
    if (reduced) return;
    for (let i = 1; i <= 6; i++) new Image().src = `/ui/ligas/${key}-0${i}.webp`;
    let i = 1;
    const start = setTimeout(() => {
      const iv = setInterval(() => {
        i++;
        setF(i);
        if (i >= 6) clearInterval(iv);
      }, 130);
    }, 500);
    return () => clearTimeout(start);
  }, [key]);
  if (!LEAGUES[to]) return <LeagueBadge tier={from} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element -- fotograma del ascenso
  return <img src={`/ui/ligas/${key}-0${f}.webp`} alt="" width={size} height={size} className="shrink-0" />;
}
