"use client";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { AudioButton } from "../ui";
import { buildRound, type Cx, type Drill } from "@/lib/connector-drills";
import { newAttemptId } from "@/lib/grading";
import { postReview } from "@/lib/review-queue";
import { playSfx } from "@/lib/audio/sfx";
import { RightBurst, RoundResult } from "../ux/RoundResult";

const ASK: Record<Drill["kind"], string> = {
  gap: "Completa la frase",
  meaning: "¿Qué significa?",
  reverse: "¿Cómo se dice en inglés?",
  role: "¿Para qué sirve?",
  listen: "Escucha: ¿qué conector oíste?",
};

/**
 * Práctica de conectores: rondas de 10 con cinco formatos. Cada respuesta cuenta en tu repaso (FSRS):
 * el primer acierto o error crea sus tarjetas y desde ahí vuelven solas cuando estás a punto de olvidarlas.
 */
export function ConnectorDrill({ all, strength, groups }: { all: Cx[]; strength: Record<string, number>; groups: { id: string; label: string; short: string; color: string }[] }) {
  const [group, setGroup] = useState<string>("mix");
  const [round, setRound] = useState<Drill[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Cx[]>([]);
  // Conectores que ya tienen tarjetas (el primer intento las crea).
  const carded = useRef(new Set(Object.keys(strength)));
  const lock = useRef(false);

  // Lo que toca: lo que aún no has visto o se te olvida más (menor estabilidad), en orden de frecuencia.
  const focus = useMemo(() => {
    const pool = all.filter((c) => group === "mix" || c.group.id === group);
    const rank = (c: Cx) => (c.id in strength ? strength[c.id] : -1);
    return [...pool].sort((a, b) => rank(a) - rank(b)).slice(0, 10);
  }, [all, group, strength]);

  function start(list = focus) {
    const six = [...list].sort(() => Math.random() - 0.5).slice(0, 6);
    setRound(buildRound(six, all, 10));
    setI(0);
    setPicked(null);
    setScore(0);
    setMissed([]);
  }

  function answer(n: number) {
    if (!round || picked !== null || lock.current) return;
    lock.current = true; // dos toques en el mismo instante no envían dos repasos
    const d = round[i];
    const ok = n === d.answer;
    setPicked(n);
    playSfx(ok ? "ok" : "bad");
    if (ok) setScore((s) => s + 1);
    else setMissed((m) => (m.some((x) => x.id === d.cx.id) ? m : [...m, d.cx]));
    // isNew crea las tarjetas (idempotente). Solo se da por creado cuando el servidor lo confirma o lo dejamos en cola.
    const id = d.cx.id;
    void postReview({ itemId: id, mode: d.kind === "listen" ? "listen" : "recog", grade: ok ? 3 : 1, correct: ok, isNew: !carded.current.has(id), attemptId: newAttemptId(), firstTry: true, ctx: "practice" }, () => carded.current.add(id)).then((r) => r && carded.current.add(id));
  }

  if (!round) {
    return (
      <section aria-labelledby="practica-cx" className="hero-card flex flex-col gap-4 p-5">
        <div>
          <h2 id="practica-cx" className="text-xl font-black">
            Practica 10 ejercicios
          </h2>
          <p className="text-sm text-muted">Completar, traducir, escuchar y saber para qué sirve cada uno. Lo que fallas vuelve en tus repasos.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Qué conectores practicar">
          {[{ id: "mix", short: "Mezcla", color: "" }, ...groups].map((g) => (
            <button key={g.id} type="button" aria-pressed={group === g.id} className={`chip-btn ${group === g.id ? "is-on" : ""}`} onClick={() => setGroup(g.id)}>
              {g.color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} aria-hidden />}
              {g.short}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-primary self-start" onClick={() => start()}>
          Empezar <ArrowRight size={18} aria-hidden />
        </button>
      </section>
    );
  }

  if (i >= round.length) {
    return (
      <section aria-live="polite" className="hero-card flex flex-col items-start gap-3 p-5">
        <p className="eyebrow text-muted">Ronda terminada</p>
        <RoundResult right={score} total={round.length} />
        {missed.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-bold text-muted">Para repasar:</p>
            <ul className="flex flex-wrap gap-1.5">
              {missed.map((c) => (
                <li key={c.id} className="chip" lang="en">
                  {c.term} · <span lang="es">{c.alt[0]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-muted">¡Sin errores! Estos ya los tienes.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {missed.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => start(missed)}>
              <RotateCcw size={18} aria-hidden /> Repetir lo fallado
            </button>
          )}
          <button type="button" className={missed.length ? "btn btn-ghost" : "btn btn-primary"} onClick={() => start()}>
            Otra ronda
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setRound(null)}>
            Cambiar de grupo
          </button>
        </div>
      </section>
    );
  }

  const d = round[i];
  const done = picked !== null;
  const ok = picked === d.answer;
  return (
    <section aria-label="Ejercicio de conectores" className="module flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={round.length} aria-valuenow={i} aria-label="Avance de la ronda">
          <div className="bar-fill h-full rounded-full bg-[var(--brand)]" style={{ width: `${(i / round.length) * 100}%` }} />
        </div>
        <span className="text-sm font-black tabular-nums text-muted">
          {i + 1}/{round.length}
        </span>
      </div>
      <p className="eyebrow" style={{ color: d.cx.group.color }}>
        {ASK[d.kind]}
      </p>
      <div className="flex items-center gap-3">
        {d.kind === "listen" && <AudioButton text={d.audio!} autoPlayKey={`${i}-${d.cx.id}`} size="lg" label="Escuchar la frase" />}
        {d.kind === "listen" ? (
          <p className="text-sm text-muted">{done ? <span lang="en">{d.prompt}</span> : "Escúchala las veces que quieras."}</p>
        ) : (
          <p className={`font-black leading-snug ${d.kind === "gap" ? "text-xl" : "text-2xl"}`} lang={d.kind === "reverse" ? "es" : "en"}>
            {d.kind === "reverse" ? `«${d.prompt}»` : d.prompt}
          </p>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {d.options.map((o, n) => (
          <button
            key={o}
            type="button"
            className="option relative text-left"
            disabled={done}
            onClick={() => answer(n)}
            data-state={done && n === d.answer ? "right" : done && n === picked ? "wrong" : undefined}
            lang={d.kind === "meaning" || d.kind === "role" ? "es" : "en"}
          >
            {o}
            {done && n === d.answer && n === picked && <RightBurst />}
          </button>
        ))}
      </div>
      {done && (
        <div className={`flex flex-col gap-2 rounded-[var(--r-md)] p-3 ${ok ? "bg-good-soft" : "bg-bad-soft"}`} role="status">
          <p className={`flex items-center gap-1.5 font-black ${ok ? "text-good" : "text-bad"}`}>
            {ok ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />} {ok ? "¡Bien!" : `Era «${d.options[d.answer]}»`}
          </p>
          <div className="flex items-start gap-2">
            {d.audio && d.kind !== "listen" && <AudioButton text={d.audio} size="sm" />}
            {!d.audio && <AudioButton text={d.cx.term} size="sm" />}
            <div className="min-w-0 text-sm">
              <p>
                <b lang="en">{d.cx.term}</b> = {d.cx.alt.join(" · ")}
              </p>
              {d.es && <p className="text-muted">{d.es}</p>}
              {d.cx.note && <p className="mt-1 text-xs text-muted">{d.cx.note}</p>}
            </div>
          </div>
        </div>
      )}
      {done && (
        <button type="button" className="btn btn-primary self-end" onClick={() => ((lock.current = false), setI(i + 1), setPicked(null))} autoFocus>
          {i + 1 < round.length ? "Siguiente" : "Ver resultado"} <ArrowRight size={18} aria-hidden />
        </button>
      )}
    </section>
  );
}
