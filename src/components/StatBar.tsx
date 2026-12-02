"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { IcoFlame, IcoFlameOff, IcoGem, IcoHeart, IcoShield } from "./Icons";
import { MyMascot, useLook } from "./Coach";
import { LIVES } from "@/lib/wardrobe";
import { onWalletChange, seedWallet, setWallet, useWallet, type Change, type Wallet } from "./wallet";

type Field = "streak" | "gems" | "lives";
const ICON: Record<Field, (p: { size?: number; className?: string }) => React.ReactNode> = { streak: IcoFlame, gems: IcoGem, lives: IcoHeart };
const NAME: Record<Field, [string, string]> = { streak: ["día de racha", "días de racha"], gems: ["gema", "gemas"], lives: ["vida", "vidas"] };

/**
 * Cabecera: a la izquierda tu mascota (abre tu perfil) y, a la derecha, racha, gemas y vidas. Cada contador abre una
 * ventanita con qué significa y qué hacer, sin salir de la pantalla en la que estás.
 * Cada cambio de saldo anima su contador, muestra cuánto cambió y por qué, y las piezas ganadas vuelan hacia él.
 */
export function StatBar({ wallet: initial, unlimited = false, goal, children }: { wallet: Wallet; unlimited?: boolean; goal?: { xp: number; target: number }; children?: React.ReactNode }) {
  const look = useLook();
  seedWallet(initial);
  const w = useWallet(initial);
  const sig = JSON.stringify(initial);
  // Datos nuevos del servidor (al navegar o refrescar): se publican y animan la diferencia.
  useEffect(() => {
    setWallet(JSON.parse(sig) as Wallet);
  }, [sig]);
  const [bumps, setBumps] = useState<Partial<Record<Field, { d: number; n: number; reason?: string; shielded?: boolean }>>>({});
  const [said, setSaid] = useState("");
  const refs = useRef<Partial<Record<Field, HTMLElement | null>>>({});
  useEffect(
    () =>
      onWalletChange((c: Change) => {
        const f = c.field as Field;
        if (!(f in ICON)) return;
        setBumps((b) => ({ ...b, [f]: { d: c.delta, n: (b[f]?.n ?? 0) + 1, reason: c.reason, shielded: c.kind === "shielded" } }));
        const [one, many] = NAME[f];
        setSaid(c.kind === "shielded" ? "La protección evitó que perdieras una vida." : `${c.delta > 0 ? "+" : "−"}${Math.abs(c.delta)} ${Math.abs(c.delta) === 1 ? one : many}${c.reason ? `: ${c.reason}` : ""}`);
        if (c.from && c.delta > 0) fly(f, c.from, refs.current[f], Math.min(8, Math.max(3, Math.abs(c.delta))));
      }),
    [],
  );
  const lives = w.lives;
  const stat = (f: Field, label: string, value: number | string, cls: string, extra?: React.ReactNode, href?: string) => {
    const Icon = f === "streak" && w.streak <= 0 ? IcoFlameOff : ICON[f];
    const b = bumps[f];
    const inner = (
      <>
        <span key={b?.n} className={b ? (b.shielded ? "stat-shield" : b.d > 0 ? "stat-up" : "stat-down") : ""}>
          <Icon size={f === "streak" || f === "lives" ? 24 : 22} className={f === "streak" && w.streak > 0 ? "flame" : ""} />
        </span>
        <span key={`v${b?.n}`} className={b ? "stat-num" : ""}>
          {value}
        </span>
        {extra}
        {b && !b.shielded && (
          <span key={`d${b.n}`} className={`stat-delta ${b.d > 0 ? "is-up" : "is-down"}`} aria-hidden>
            {b.d > 0 ? "+" : "−"}
            {Math.abs(b.d)}
          </span>
        )}
      </>
    );
    // Las gemas llevan directo a la tienda (ahí se gastan); racha y vidas abren su explicación.
    return href ? (
      <Link ref={(el) => void (refs.current[f] = el)} href={href} className={`stat ${cls} relative`} aria-label={label} title={b?.reason}>
        {inner}
      </Link>
    ) : (
      <button ref={(el) => void (refs.current[f] = el)} type="button" popoverTarget={`pop-${f}`} className={`stat ${cls} relative`} aria-label={label} title={b?.reason}>
        {inner}
      </button>
    );
  };
  // Perfil, Ajustes y Armario no son pestañas de abajo: lo que se enciende es tu mascota (de ahí se abren).
  const path = usePathname();
  const meOn = ["/perfil", "/ajustes", "/armario", "/admin"].some((h) => path === h || path.startsWith(h + "/"));
  return (
    <div className="statbar">
      <Link href="/perfil" className="statbar-pet mr-auto" aria-current={meOn ? "page" : undefined} aria-label={`${look.name}, tu mascota. Ver tu perfil`}>
        <MyMascot size={40} animate="none" mood="happy" />
      </Link>
      <div className="flex items-center gap-0.5" role="group" aria-label="Tus contadores">
        {stat("streak", `${w.streak} ${w.streak === 1 ? "día" : "días"} de racha`, w.streak, "stat-fire")}
        {stat("gems", `${w.gems} gemas. Ir a la tienda`, w.gems, "stat-gem", null, "/tienda")}
        {stat(
          "lives",
          unlimited ? "Vidas ilimitadas" : `${lives} vidas${w.shield ? ", con protección activa" : ""}`,
          unlimited ? "∞" : lives,
          "stat-heart",
          w.shield ? (
            <span className="absolute -right-0.5 -top-0.5" aria-hidden>
              <IcoShield size={15} />
            </span>
          ) : null,
        )}
        {children}
      </div>
      <StatPop id="pop-streak" icon={<IcoFlame size={44} className="flame" />} title={`${w.streak} ${w.streak === 1 ? "día" : "días"} de racha`} tone="fire">
        <p>Cumple tu meta de cada día para que tu racha siga creciendo.</p>
        {goal && (
          <div className="mt-3">
            <p className="flex justify-between text-sm font-black">
              <span>Meta de hoy</span>
              <span className={goal.xp >= goal.target ? "text-good" : "text-muted"}>{goal.xp >= goal.target ? "¡Cumplida!" : `${Math.min(goal.xp, goal.target)} de ${goal.target} XP`}</span>
            </p>
            <span className="mt-1.5 block h-3 overflow-hidden rounded-full bg-surface-2">
              <span className="block h-full rounded-full bg-fire" style={{ width: `${Math.min(100, (goal.xp / Math.max(1, goal.target)) * 100)}%` }} />
            </span>
          </div>
        )}
        <PopLink href="/progreso">Ver mi calendario</PopLink>
      </StatPop>
      <StatPop id="pop-lives" icon={<IcoHeart size={44} />} title={unlimited ? "Vidas ilimitadas" : `${lives} ${lives === 1 ? "vida" : "vidas"}`} tone="heart">
        {!unlimited && (
          <p className="mb-2 flex gap-1" aria-hidden>
            {Array.from({ length: Math.max(LIVES.max, lives) }, (_, i) => (
              <span key={i} className={i < lives ? "" : "opacity-25 grayscale"}>
                <IcoHeart size={26} />
              </span>
            ))}
          </p>
        )}
        <p>{unlimited ? "Puedes equivocarte sin perder vidas." : `Cada error en algo nuevo cuesta una vida. Recuperas una cada ${LIVES.practiceGoal} aciertos repasando, y mañana recibes una más.`}</p>
        {!unlimited && <PopLink href="/sesion?repaso=1">Repasar para recuperar vidas</PopLink>}
        {!unlimited && (
          <Link href="/tienda?tab=vidas" className="mt-2 block text-center text-sm font-extrabold text-brand-ink underline-offset-4 hover:underline">
            Ver la tienda de vidas
          </Link>
        )}
      </StatPop>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** Piezas que vuelan desde donde se ganaron hasta su contador. */
function fly(f: Field, from: { x: number; y: number }, to: HTMLElement | null | undefined, n: number) {
  if (!to || matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced") return;
  const r = to.getBoundingClientRect();
  const color = f === "gems" ? "#7c6cf0" : f === "lives" ? "#ff5a79" : "#ff8a3d";
  for (let i = 0; i < n; i++) {
    const el = document.createElement("span");
    el.className = "fly-token";
    el.style.background = color;
    el.style.left = `${from.x}px`;
    el.style.top = `${from.y}px`;
    document.body.appendChild(el);
    const dx = r.left + 14 - from.x;
    const dy = r.top + r.height / 2 - from.y;
    const spread = (Math.random() - 0.5) * 80;
    el.animate(
      [
        { transform: "translate(-50%,-50%) scale(.4)", opacity: 0 },
        { transform: `translate(calc(-50% + ${spread}px), calc(-50% - 40px)) scale(1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 0.9 },
      ],
      { duration: 700 + i * 70, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" },
    ).onfinish = () => el.remove();
  }
}

/** Ventanita de un contador (popover nativo: se cierra tocando fuera o con Escape). */
function StatPop({ id, icon, title, tone, children }: { id: string; icon: React.ReactNode; title: string; tone: "fire" | "gem" | "heart"; children: React.ReactNode }) {
  return (
    <div id={id} popover="auto" className={`stat-pop is-${tone}`} role="dialog" aria-label={title}>
      <div className="flex items-center gap-3">
        <span className="shrink-0">{icon}</span>
        <b className="font-display text-2xl font-black leading-tight">{title}</b>
      </div>
      <div className="mt-3 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

function PopLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="btn btn-primary mt-4 h-12 min-h-12 w-full text-sm" onClick={(e) => (e.currentTarget.closest("[popover]") as HTMLElement | null)?.hidePopover?.()}>
      {children}
    </Link>
  );
}
