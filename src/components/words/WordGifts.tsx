"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { ChestScene, type Outcome } from "../armario/Chests";
import { centerOf, post } from "../armario/api";
import { useLook } from "../Coach";
import { playSfx } from "@/lib/audio/sfx";
import { CHESTS } from "@/lib/wardrobe";

type Gift = { n: number; gems: number; chest?: string; state: "claimed" | "ready" | "locked"; left: number };

/** Hitos de palabras dominadas: se cobran a mano (gemas y, en los grandes, un cofre gratis con su animación). */
export function WordGifts({ gifts }: { gifts: Gift[] }) {
  const router = useRouter();
  const look = useLook();
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [scene, setScene] = useState<{ chest: number; result: Outcome } | null>(null);

  async function claim(g: Gift, el: HTMLElement) {
    setBusy(g.n);
    setErr("");
    const j = (await post("/api/words", { action: "claim", n: g.n }, { reason: `${g.n} palabras dominadas`, from: centerOf(el) })) as { ok?: boolean; error?: string; chest?: string; result?: Outcome & { ok: boolean } };
    setBusy(null);
    if (!j.ok) return setErr(j.error ?? "No se pudo cobrar.");
    playSfx("gem");
    if (j.chest && j.result?.ok) setScene({ chest: Math.max(0, CHESTS.findIndex((c) => c.id === j.chest)), result: j.result });
    router.refresh();
  }

  return (
    <>
      <ol className="words-gifts" aria-label="Regalos por palabras dominadas">
        {gifts.map((g) => (
          <li key={g.n} className={`words-gift is-${g.state}`}>
            <span className="words-gift-icon" aria-hidden>
              {/* Insignia del hito (arte de Codex, tanda M): a color si ya la ganaste, en gris si aún no. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- insignia */}
              <img src={`/ui/insignias/insignia-vocabulario-${g.n}${g.state === "locked" ? "-bloqueada" : ""}.webp`} alt="" width={52} height={52} />
            </span>
            <b className="font-display text-lg leading-none">{g.n.toLocaleString("es-MX")}</b>
            <span className="text-[0.7rem] font-bold text-muted">
              +{g.gems} gemas{g.chest ? " · cofre" : ""}
            </span>
            {g.state === "ready" ? (
              <button type="button" className="btn btn-accent h-8 min-h-8 px-2 text-xs" disabled={busy !== null} onClick={(e) => void claim(g, e.currentTarget)}>
                Cobrar
              </button>
            ) : g.state === "claimed" ? (
              <span className="flex items-center gap-1 text-xs font-black text-good">
                <Check size={14} aria-hidden /> Cobrado
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-bold text-muted">
                <Lock size={12} aria-hidden /> faltan {g.left.toLocaleString("es-MX")}
              </span>
            )}
          </li>
        ))}
      </ol>
      {err && (
        <p role="alert" className="text-sm font-bold text-bad">
          {err}
        </p>
      )}
      {scene && <ChestScene look={look} chest={scene.chest} result={scene.result} test={false} onClose={() => setScene(null)} />}
    </>
  );
}
