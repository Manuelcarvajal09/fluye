"use client";
import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Mascot } from "../Mascot";
import { Burst } from "../Burst";
import { IcoBoost, IcoGem } from "../Icons";
import { playSfx, type Sfx } from "@/lib/audio/sfx";

export type GiftKind = "letter" | "gems" | "boost";
export type Pet = { species: string; wear: string[]; name: string };

const reducedMotion = () => typeof window !== "undefined" && (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced");

/** Lo que va dentro del sobre. */
export function GiftContent({ kind, amount, message, big = false }: { kind: GiftKind; amount: number; message?: string; big?: boolean }) {
  if (kind === "letter")
    return (
      <div className={`gift-letter ${big ? "is-big" : ""}`}>
        {big && message ? <p className="whitespace-pre-wrap break-words">{message}</p> : <span aria-hidden className="gift-lines" />}
      </div>
    );
  if (kind === "gems")
    return (
      <div className="flex flex-col items-center">
        <span className="flex -space-x-2">
          <IcoGem size={big ? 44 : 26} />
          <IcoGem size={big ? 54 : 30} />
          <IcoGem size={big ? 44 : 26} />
        </span>
        {big && <b className="mt-1 text-xl">+{amount} gemas</b>}
      </div>
    );
  return (
    <div className="flex flex-col items-center">
      <IcoBoost size={big ? 64 : 34} />
      {big && <b className="mt-1 text-xl">Doble XP · 15 min</b>}
    </div>
  );
}

/** Sobre en una pieza (para listas y miniaturas). */
export function Envelope({ open = false, sealed = false }: { open?: boolean; sealed?: boolean }) {
  return (
    <svg viewBox="0 0 120 84" className="h-full w-full overflow-visible" aria-hidden>
      <rect x="4" y="14" width="112" height="66" rx="9" fill="#ffd9a8" />
      <path d="M4 26l56 34 56-34v50a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#ffcb8a" />
      <g className={`env-flap ${open ? "is-open" : ""}`} style={{ transformOrigin: "60px 16px" }}>
        <path d="M6 16q0-3 4-3h100q4 0 4 3L60 52z" fill="#f2b06a" />
      </g>
      {sealed && (
        <g className="env-seal">
          <circle cx="60" cy="50" r="11" fill="#ff5a79" />
          <path d="M60 56c-5-3-6.500-6-4.500-8 1.400-1.400 3.500-1 4.500.6 1-1.600 3.100-2 4.500-.6 2 2 .5 5-4.500 8z" fill="#fff" />
        </g>
      )}
    </svg>
  );
}

/** Ala de papel: sale al volar y aletea. */
const Wing = ({ side }: { side: "l" | "r" }) => (
  <svg viewBox="0 0 60 40" className={`gs-wing is-${side}`} aria-hidden>
    <path d="M58 30C44 8 22 0 2 4c10 4 14 8 16 12-8-1-14 1-18 4 10 1 16 4 20 8-6 1-10 4-12 8 16-4 34-4 50-6Z" fill="#fff" />
    <path d="M58 30C44 12 26 6 10 6c12 4 22 10 30 20Z" fill="#e8eef8" />
  </svg>
);

/** El papel de dentro: la carta se «escribe» sola (líneas que se dibujan) o lleva el regalo. */
function Paper({ kind, message }: { kind: GiftKind; message?: string }) {
  if (kind !== "letter")
    return (
      <span className="gs-paper-gift">
        <GiftContent kind={kind} amount={0} />
      </span>
    );
  const text = (message ?? "").trim();
  return (
    <span className="gs-paper-letter">
      {text ? (
        <span className="gs-ink">{text.length > 70 ? text.slice(0, 68) + "…" : text}</span>
      ) : (
        [0, 1, 2, 3].map((n) => <i key={n} className="gs-line" style={{ "--n": n } as React.CSSProperties} />)
      )}
      <i className="gs-sign" />
    </span>
  );
}

type Phase = "write" | "fold" | "seal" | "fly" | "arrive" | "open" | "reveal" | "done";
const FLOW: Record<"send" | "receive", { phase: Phase; ms: number; sfx?: Sfx }[]> = {
  send: [
    { phase: "write", ms: 1300 },
    { phase: "fold", ms: 850 },
    { phase: "seal", ms: 800, sfx: "ok" },
    { phase: "fly", ms: 1350, sfx: "gem" },
    { phase: "done", ms: 0 },
  ],
  receive: [
    { phase: "arrive", ms: 1350 },
    { phase: "open", ms: 950, sfx: "chest-open" },
    { phase: "reveal", ms: 1000, sfx: "level" },
    { phase: "done", ms: 0 },
  ],
};

/**
 * Recorrido animado de un regalo, con el sobre en capas (fondo, papel, bolsillo, solapa en 3D y lacre).
 * Enviar: la carta se escribe, se dobla y entra al sobre; la solapa se cierra, se estampa el lacre, al sobre le salen
 * alas y se va volando en curva, dejando una estela de corazones.
 * Recibir: el sobre llega volando, aterriza con un rebote, el lacre se rompe en dos, se abre la solapa y la carta sale
 * del bolsillo y se despliega para leerla.
 */
export function GiftScene({ mode, kind, amount, message, pet, otherName, onDone, onClose, children }: { mode: "send" | "receive"; kind: GiftKind; amount: number; message?: string; pet: Pet; otherName: string; onDone?: () => void; onClose: () => void; children?: React.ReactNode }) {
  const flow = FLOW[mode];
  const [i, setI] = useState(() => (reducedMotion() ? flow.length - 1 : 0));
  const phase = flow[i].phase;
  const closeRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    const step = flow[i];
    if (step.sfx) playSfx(step.sfx);
    if (step.phase === "done") {
      doneRef.current?.();
      closeRef.current?.focus();
      return;
    }
    const t = setTimeout(() => setI((n) => n + 1), step.ms);
    return () => clearTimeout(t);
  }, [i, flow]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const mood = mode === "send" ? (phase === "write" ? "think" : phase === "fold" || phase === "seal" ? "happy" : "cheer") : phase === "arrive" ? "wow" : phase === "open" ? "happy" : "cheer";
  const what = kind === "letter" ? "tu carta" : "tu regalo";
  const title =
    mode === "send"
      ? { write: kind === "letter" ? "Escribiendo tu carta…" : "Preparando tu regalo…", fold: "Al sobre…", seal: "Sellando con cariño…", fly: "¡Allá va!", done: `¡${kind === "letter" ? "Carta enviada" : "Regalo enviado"} a ${otherName}!` }[phase as "write"]
      : { arrive: "¡Llegó algo a tu buzón!", open: "Abriendo…", reveal: kind === "letter" ? `Carta de ${otherName}` : `Regalo de ${otherName}`, done: kind === "letter" ? `Carta de ${otherName}` : `Regalo de ${otherName}` }[phase as "arrive"];

  return (
    <div className="scene-backdrop" role="dialog" aria-modal="true" aria-label={mode === "send" ? `Enviando ${what}` : `Abriendo ${what}`}>
      <div className={`gift-stage gs mode-${mode} phase-${phase} kind-${kind}`}>
        <span className="gs-cloud is-a" aria-hidden />
        <span className="gs-cloud is-b" aria-hidden />
        <button ref={closeRef} type="button" className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-surface/80" onClick={onClose} aria-label="Cerrar">
          <X size={20} />
        </button>
        <p key={phase} className="gs-title text-center font-display text-2xl font-black" aria-live="polite">
          {title}
        </p>
        <div className="gs-floor">
          <span className="gs-pet">
            {/* Las tres poses de la escena se montan desde el inicio y solo se ve la actual: al cambiar de pose la ropa
                ya está descargada y aparece completa, no capa por capa. */}
            {(mode === "send" ? (["think", "happy", "cheer"] as const) : (["wow", "happy", "cheer"] as const)).map((m) => (
              <span key={m} className={m === mood ? "block" : "invisible absolute inset-0"}>
                <Mascot species={pet.species} wear={pet.wear} mood={m} size={124} animate="none" decorative />
              </span>
            ))}
          </span>
          {mode === "receive" && <span className="gs-mailbox" aria-hidden />}

          <span className="gs-trail" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <i key={n} style={{ "--n": n } as React.CSSProperties} />
            ))}
          </span>

          <span className="gs-env">
            <span className="gs-shadow" aria-hidden />
            <span className="gs-body">
              <Wing side="l" />
              <Wing side="r" />
              <svg viewBox="0 0 120 84" className="gs-layer gs-back" aria-hidden>
                <rect x="4" y="14" width="112" height="66" rx="9" fill="#eaa35c" />
                <rect x="10" y="18" width="100" height="40" rx="5" fill="#d98e46" opacity=".35" />
              </svg>
              <span className="gs-paper">
                <Paper kind={kind} message={mode === "send" ? message : undefined} />
              </span>
              <svg viewBox="0 0 120 84" className="gs-layer gs-front" aria-hidden>
                <path d="M4 22 58 56 4 80Z" fill="#ffd29b" />
                <path d="M116 22 62 56 116 80Z" fill="#ffd29b" />
                <path d="M4 80 60 42 116 80Z" fill="#ffc47e" />
                <path d="M4 22v53a5 5 0 0 0 5 5h102a5 5 0 0 0 5-5V22l-4 3v48a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V25Z" fill="#f6b56f" opacity=".5" />
              </svg>
              <span className="gs-flap" aria-hidden>
                <svg viewBox="0 0 120 50" className="h-full w-full">
                  <path d="M4 3q0-3 4-3h104q4 0 4 3L64 44q-4 3-8 0Z" fill="#f2b06a" />
                  <path d="M10 3h100L60 38Z" fill="#f7c287" opacity=".6" />
                </svg>
              </span>
              <span className="gs-seal" aria-hidden>
                <i className="is-l" />
                <i className="is-r" />
                <b className="gs-ring" />
              </span>
            </span>
          </span>

          {mode === "send" && phase === "done" && (
            <span className="gs-sent" aria-hidden>
              <Check size={30} strokeWidth={3.5} />
            </span>
          )}
          {mode === "receive" && (phase === "reveal" || phase === "done") && (
            <span className="gs-reveal">
              <Burst kind="stars" count={16} spread={120} size={16} />
              {kind === "gems" && (
                <span className="gs-gems" aria-hidden>
                  {[0, 1, 2, 3, 4].map((n) => (
                    <i key={n} style={{ "--n": n } as React.CSSProperties}>
                      <IcoGem size={22} />
                    </i>
                  ))}
                </span>
              )}
              <span className="gs-unfold">
                <GiftContent kind={kind} amount={amount} message={message} big />
              </span>
            </span>
          )}
        </div>
        <div className={`gs-actions flex flex-col items-center gap-3 ${phase === "done" ? "is-on" : ""}`} inert={phase !== "done"} aria-hidden={phase !== "done"}>
          {children}
        </div>
      </div>
    </div>
  );
}
