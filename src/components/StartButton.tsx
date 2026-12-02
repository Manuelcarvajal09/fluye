"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Play, RotateCcw } from "lucide-react";
import { readSavedSession } from "@/lib/sessionSave";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/**
 * Acción principal de Inicio: seguir con tu camino, o retomar la sesión interrumpida guardada en este dispositivo.
 * `tone="onbrand"`: botón claro para ir sobre la tarjeta de color.
 */
export function StartButton({ href, label = "Comenzar mi sesión", tone }: { href: string; label?: string; tone?: "onbrand" }) {
  const main = tone === "onbrand" ? "btn btn-onbrand" : "btn btn-primary";
  const alt = tone === "onbrand" ? "btn btn-onbrand-ghost" : "btn btn-ghost";
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      const s = readSavedSession();
      return s ? `${s.i}/${s.queue.length}|${s.meta.title ?? ""}` : "";
    },
    () => "",
  );
  if (saved) {
    const [pos, title] = saved.split("|");
    const [i, n] = pos.split("/").map(Number);
    return (
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link href="/sesion?reanudar=1" className={`${main} h-15 grow text-lg`}>
          <RotateCcw size={22} aria-hidden /> Retomar mi sesión
          <span className="btn-count">{Math.round((i / n) * 100)} %</span>
        </Link>
        <Link href={href} className={`${alt} h-15`}>
          Empezar otra
        </Link>
        <span className="sr-only">{title}</span>
      </div>
    );
  }
  return (
    <Link href={href} className={`${main} h-15 w-full text-lg sm:w-auto sm:min-w-72`}>
      <Play size={22} fill="currentColor" aria-hidden /> {label}
    </Link>
  );
}
