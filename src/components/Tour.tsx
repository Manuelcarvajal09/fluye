"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { MyMascot, useLook } from "./Coach";
import { IcoCards, IcoFlame, IcoGem, IcoPeople, IcoShop } from "./Icons";
import { MapIcon, Moon, Play, Sun, Sunset } from "lucide-react";
import type { Mood } from "@/lib/wardrobe";
import { TOUR_V } from "@/lib/study-plan";

/**
 * Recorrido de bienvenida: cinco tarjetas cortas la primera vez que alguien llega a Hoy (después de las preguntas
 * iniciales). Se puede saltar en cualquier momento y volver a ver desde el Perfil. No bloquea nada: es un diálogo.
 */
type Slide = { art: string; mood: Mood; title: string; text: string; points: { icon: React.ReactNode; text: string }[] };

/** `again`: ya lo había visto (versión anterior); se le muestra una vez lo nuevo y termina sin mandarlo a una sesión. */
export function Tour({ auto, minutes = 5, again = false }: { auto: boolean; minutes?: number; again?: boolean }) {
  const router = useRouter();
  const look = useLook();
  const [open, setOpen] = useState(auto);
  const [i, setI] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const slides: Slide[] = [
    {
      art: "estudiar-cada-dia",
      mood: "happy",
      title: `¡Hola! Soy ${look.name}`,
      text: "Te acompaño a aprender inglés para la vida real. En un minuto te enseño cómo funciona Fluye.",
      points: [{ icon: <Play size={18} fill="currentColor" aria-hidden />, text: "En Inicio está tu camino: toca «Continuar» y sigues justo donde te quedaste. Con 5 o 10 minutos basta." }],
    },
    {
      art: "repasos-que-vuelven",
      mood: "think",
      title: "Tu día en tres momentos",
      text: "No tienes que pensar qué hacer: en Inicio, «Tu plan de hoy» te marca lo que toca y se va palomeando solo.",
      points: [
        { icon: <Sun size={18} aria-hidden />, text: "En la mañana, tu parada del camino: palabras nuevas y un poco de repaso (5–10 min)." },
        { icon: <Moon size={18} aria-hidden />, text: "En la noche, «Repasar» y el tema del día. Repasar nunca te quita vidas: equivócate sin miedo." },
        { icon: <Sunset size={18} aria-hidden />, text: "Para cerrar, platica 5 minutos con tu mascota y registra tu día en el diario." },
      ],
    },
    {
      art: "mapa-explorar",
      mood: "wow",
      title: "Un tema distinto cada día",
      text: "Así en una semana pasas por todo lo que tiene Fluye, sin que se te olvide nada.",
      points: [
        { icon: <MapIcon size={18} aria-hidden />, text: "Lunes gramática · martes inglés real (slang) · miércoles series · jueves conversación." },
        { icon: <Play size={18} fill="currentColor" aria-hidden />, text: "Viernes música · sábado una misión (súper, médico, trabajo) · domingo una lectura tranquila." },
        { icon: <IcoShop size={20} />, text: "¿Con ganas de más? En Practicar está todo, ordenado de A1 a C2." },
      ],
    },
    {
      art: "racha-gemas-liga",
      mood: "cheer",
      title: "Racha, gemas y liga",
      text: "La constancia cuenta más que la perfección.",
      points: [
        { icon: <IcoFlame size={20} />, text: "Cumple tu meta diaria para mantener la racha." },
        { icon: <IcoGem size={20} />, text: "Ganas gemas al estudiar y cumplir retos; con ellas abres cofres y vistes a tu mascota." },
        { icon: <IcoPeople size={20} />, text: "Cada semana compites en una liga y puedes mandar regalos a tus amistades." },
      ],
    },
    {
      art: "campana-avisos",
      mood: "proud",
      title: again ? "¡Eso es todo!" : "¡Listo para empezar!",
      text: "La campana de arriba te avisa de regalos, la liga y recordatorios. Este recorrido está siempre en tu Perfil.",
      points: [{ icon: <IcoCards size={20} />, text: again ? "Abre «Tu plan de hoy» en Inicio y sigue el paso resaltado." : "Empieza con tu primera sesión: hoy tienes doble XP durante 15 minutos." }],
    },
  ];
  const s = slides[i];
  const last = i === slides.length - 1;

  useEffect(() => {
    if (open) next.current?.focus();
  }, [open, i]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && finish(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function finish(start: boolean) {
    setOpen(false);
    void fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ settings: { tour: true, tourV: TOUR_V } }) }).catch(() => {});
    if (start) router.push(`/sesion?min=${minutes}`);
    else router.replace("/hoy");
  }

  if (!open || !mounted) return null;
  // En el body: ningún contenedor animado de la página lo recorta ni lo deja bajo el menú.
  return createPortal(
    <div className="scene-backdrop" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-card">
        <div className="flex items-center justify-between gap-3">
          <ol className="flex gap-1.5" aria-label={`Paso ${i + 1} de ${slides.length}`}>
            {slides.map((_, n) => (
              <li key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-brand" : n < i ? "w-3 bg-brand/50" : "w-3 bg-line"}`} />
            ))}
          </ol>
          {!last && (
            <button type="button" className="text-sm font-extrabold text-muted underline-offset-4 hover:underline" onClick={() => finish(false)}>
              Saltar
            </button>
          )}
        </div>
        <div key={i} className="fade-up flex flex-col items-center gap-3 text-center">
          {/* Ilustración del paso (tanda I) con tu mascota en el hueco de la izquierda. */}
          <div className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element -- ilustración del recorrido */}
            <img src={`/ui/avisos/bienvenida-${s.art}.webp`} alt="" width={720} height={480} className="h-auto w-full rounded-[var(--r-md)]" />
            <span className="absolute bottom-[4%] left-[3%] w-[36%]">
              <MyMascot size={110} mood={s.mood} />
            </span>
          </div>
          <h2 id="tour-title" className="font-display text-2xl font-extrabold">
            {s.title}
          </h2>
          <p className="max-w-sm text-muted">{s.text}</p>
          <ul className="flex w-full flex-col gap-2 text-left">
            {s.points.map((p) => (
              <li key={p.text} className="flex items-start gap-3 rounded-[var(--r-md)] bg-surface-2 p-3 text-sm">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-ink">{p.icon}</span>
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-2">
          {i > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setI(i - 1)}>
              Atrás
            </button>
          )}
          {last ? (
            <button ref={next} type="button" className="btn btn-primary flex-1" onClick={() => finish(!again)}>
              {again ? "Ver mi plan de hoy" : "Empezar mi primera sesión"}
            </button>
          ) : (
            <button ref={next} type="button" className="btn btn-primary flex-1" onClick={() => setI(i + 1)}>
              Siguiente
            </button>
          )}
        </div>
        {last && !again && (
          <button type="button" className="-mt-2 self-center text-sm font-extrabold text-muted underline-offset-4 hover:underline" onClick={() => finish(false)}>
            Prefiero ver la app primero
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
