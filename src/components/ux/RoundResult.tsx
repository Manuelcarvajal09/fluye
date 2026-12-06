"use client";
import { useEffect } from "react";
import { MyMascot } from "../Coach";
import { Burst } from "../Burst";
import { playSfx } from "@/lib/audio/sfx";

/** Sonido de respuesta, igual en todos los ejercicios (acierto alegre; fallo grave y amable). */
export const answerFx = (ok: boolean) => playSfx(ok ? "ok" : "bad");

/** Estrellitas que salen de la opción correcta que tocaste (su contenedor debe ser `relative`). */
export const RightBurst = () => <Burst kind="stars" count={8} spread={46} size={12} />;

/**
 * Cierre de una ronda de práctica, igual en todos los ejercicios: la mascota reacciona, perfecto tiene medalla y brillo,
 * y fallar nunca regaña (se dice qué ganaste y que lo fallado vuelve en tus repasos).
 */
export function RoundResult({ right, total, children }: { right: number; total: number; children?: React.ReactNode }) {
  const perfect = total > 0 && right === total;
  const good = total > 0 && right / total >= 0.7;
  useEffect(() => playSfx(perfect ? "level" : good ? "done" : "ok"), [perfect, good]);
  const text = perfect ? "¡Perfecto! No fallaste ni una." : good ? "¡Muy bien! Ya casi lo dominas." : right > 0 ? "Vas bien: lo que fallaste es justo lo que más te enseña." : "Buen comienzo: repítelo y verás cómo sube.";
  return (
    <div role="status" className="round-result relative flex items-center gap-3 rounded-[var(--r-lg)] border-2 border-line bg-surface p-4 shadow-card">
      {good && <Burst kind={perfect ? "stars" : "mix"} count={perfect ? 16 : 10} spread={110} size={16} />}
      <MyMascot size={72} mood={perfect ? "cheer" : good ? "proud" : "encourage"} animate="hop" />
      <div className="flex min-w-0 flex-col gap-1">
        {perfect && <span className="perfect-badge relative self-start !px-3 !py-1 !text-sm">⭐ Ronda perfecta</span>}
        <p className="font-display text-xl font-black leading-tight">
          {right} de {total} correctas
        </p>
        <p className="text-sm font-bold text-muted">{text}</p>
        {children}
      </div>
    </div>
  );
}
