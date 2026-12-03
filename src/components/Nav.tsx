"use client";
import { Fragment, useEffect, useRef, type ComponentType } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Repeat2 } from "lucide-react";
import { MyMascot, useLook } from "./Coach";
import { PROFILE_FAMILY, PROFILE_FROM } from "./ux/BackBar";
import { IcoBook, IcoChart, IcoChest, IcoCompass, IcoGem, IcoHome, IcoPeople, IcoShop } from "./Icons";

type Ico = ComponentType<{ size?: number; className?: string }>;
type Section = { href: string; label: string; icon: Ico; match: string[]; group?: string };

/**
 * Tres lugares, tres preguntas (igual en móvil y escritorio):
 *  - Inicio: «¿qué sigue?» → tu camino, con un solo botón para continuar.
 *  - Practicar: «¿qué más puedo hacer?» → todo lo demás, ordenado por habilidad.
 *  - Repasar (botón): «¿qué me toca recordar?» → lo pendiente de hoy, sin nada nuevo.
 */
const PRACTICE = ["/explorar", "/rutas", "/practicar", "/musica", "/series", "/sonidos", "/ritmo", "/lecturas", "/noticias", "/diario", "/palabras", "/charla"];
/** Escritorio: cada sección con su icono ilustrado. */
const SIDE: Section[] = [
  { href: "/hoy", label: "Inicio", icon: IcoHome, match: ["/hoy", "/mapa"], group: "Aprender" },
  { href: "/explorar", label: "Practicar", icon: IcoCompass, match: PRACTICE },
  { href: "/biblioteca", label: "Biblioteca", icon: IcoBook, match: ["/biblioteca"] },
  { href: "/amigos", label: "Amigos", icon: IcoPeople, match: ["/amigos", "/ligas"], group: "Tú" },
  { href: "/progreso", label: "Progreso", icon: IcoChart, match: ["/progreso"] },
  { href: "/armario", label: "Armario", icon: IcoShop, match: ["/armario"] },
  { href: "/tienda", label: "Tienda", icon: IcoChest, match: ["/tienda"] },
];
/** Móvil: cuatro destinos + Repasar al centro. Perfil, Armario y Ajustes se abren desde la mascota de arriba (y las gemas). */
const TABS: Section[] = [
  { href: "/hoy", label: "Inicio", icon: IcoHome, match: ["/hoy", "/mapa"] },
  { href: "/explorar", label: "Practicar", icon: IcoCompass, match: [...PRACTICE, "/biblioteca", "/repaso"] },
  { href: "/amigos", label: "Amigos", icon: IcoPeople, match: ["/amigos", "/ligas"] },
  { href: "/progreso", label: "Progreso", icon: IcoChart, match: ["/progreso"] },
];
/** Con repasos pendientes, el botón abre directo la sesión de repaso; al día, lleva a las tarjetas (adelantar o practicar). */
const reviewHref = (due: number) => (due > 0 ? "/sesion?repaso=1" : "/repaso");
const reviewLabel = (due: number) => (due > 0 ? `Repasar ahora: ${due} ${due === 1 ? "pendiente" : "pendientes"}` : "Repasar: estás al día");

export function Nav({ due, gems }: { due: number; gems: number }) {
  const path = usePathname();
  const look = useLook();
  const active = (m: string[]) => m.some((h) => path === h || path.startsWith(h + "/"));
  const perfilOn = active(["/perfil", "/ajustes", "/admin"]);
  useKeyboardFlag();
  useProfileOrigin(path);
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/70 px-4 py-6 backdrop-blur lg:flex 3xl:w-76">
        <Link href="/hoy" className="mb-6 flex items-center gap-2.5 px-2 font-display text-[1.7rem] font-extrabold tracking-tight">
          <Logo size={34} /> Fluye
        </Link>
        <Link href={reviewHref(due)} className="btn btn-primary mb-5 h-13 w-full justify-start gap-3 text-base" aria-label={reviewLabel(due)}>
          <Repeat2 size={20} strokeWidth={3} aria-hidden /> Repasar
          {due > 0 && <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-black text-text">{due > 99 ? "99+" : due}</span>}
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-0.5">
          {SIDE.map(({ href, label, icon: Icon, match, group }) => (
            <Fragment key={href}>
              {group && <p className="nav-group">{group}</p>}
              <Link href={href} aria-current={active(match) ? "page" : undefined} className="nav-link">
                <Icon size={28} /> {label}
                <Pending />
              </Link>
            </Fragment>
          ))}
        </nav>
        <Link href="/perfil" aria-current={perfilOn ? "page" : undefined} className={`mt-auto flex items-center gap-3 rounded-[1.4rem] border p-2.5 pr-4 transition-colors ${perfilOn ? "border-brand/50 bg-brand-soft" : "border-line bg-surface hover:border-brand/40"}`} aria-label={`${look.name}, tu compañero. Ver perfil`}>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft">
            <MyMascot size={52} animate="none" mood="happy" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-black">{look.name}</span>
            <span className="mt-0.5 flex items-center gap-1 text-sm font-bold text-muted">
              <IcoGem size={16} /> {gems} gemas
            </span>
          </span>
        </Link>
      </aside>

      <nav aria-label="Principal" className="tabbar lg:hidden">
        <ul>
          {TABS.slice(0, 2).map((s) => (
            <Tab key={s.href} s={s} on={active(s.match)} />
          ))}
          <li>
            <Link href={reviewHref(due)} className="study" aria-label={reviewLabel(due)}>
              <span className="ico">
                <Repeat2 size={21} strokeWidth={3} aria-hidden />
                {due > 0 && <span className="badge">{due > 99 ? "99+" : due}</span>}
              </span>
              Repasar
              <Pending />
            </Link>
          </li>
          <Tab s={TABS[2]} on={active(TABS[2].match)} />
          {/* El perfil está en la mascota de arriba a la izquierda; aquí va tu progreso (lo que aprendiste). */}
          <Tab s={TABS[3]} on={active(TABS[3].match)} />
        </ul>
      </nav>
    </>
  );
}

/**
 * Mientras escribes en un campo de texto, la barra de abajo se esconde (data-kb en <html>). En iPhone, al abrir y cerrar el
 * teclado, las barras fijas pueden quedarse a media pantalla; escondida no estorba ni se descoloca, y vuelve al cerrar.
 */
const TYPING = "input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]), textarea, [contenteditable='true']";
function useKeyboardFlag() {
  useEffect(() => {
    const root = document.documentElement;
    // Marca que esta pestaña ya pasó por la app: «salir» de una sesión puede volver atrás en vez de ir siempre a Inicio.
    try {
      sessionStorage.setItem("fluye:inapp", "1");
    } catch {}
    const isTyping = (el: Element | null) => !!el && el instanceof HTMLElement && el.matches(TYPING);
    const onIn = (e: FocusEvent) => {
      if (isTyping(e.target as Element)) root.dataset.kb = "1";
    };
    let t: ReturnType<typeof setTimeout> | undefined;
    const onOut = () => {
      clearTimeout(t);
      // Al pasar de un campo a otro, el foco sale y entra: se espera un instante para no parpadear.
      t = setTimeout(() => {
        if (!isTyping(document.activeElement)) delete root.dataset.kb;
      }, 80);
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      clearTimeout(t);
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      delete root.dataset.kb;
    };
  }, []);
}

/**
 * Recuerda desde dónde abriste el perfil: al entrar a él (o a Ajustes/Armario) desde otra pantalla se guarda esa pantalla,
 * y el ✕ del perfil vuelve ahí aunque en medio hayas ido a Ajustes y regresado.
 */
function useProfileOrigin(path: string) {
  const prev = useRef<string | null>(null);
  useEffect(() => {
    const here = location.pathname + location.search;
    try {
      if (PROFILE_FAMILY.test(path)) {
        if (prev.current && !PROFILE_FAMILY.test(prev.current)) sessionStorage.setItem(PROFILE_FROM, prev.current);
        else if (!prev.current) sessionStorage.removeItem(PROFILE_FROM);
      }
    } catch {}
    prev.current = here;
  }, [path]);
}

function Tab({ s, on }: { s: Section; on: boolean }) {
  const Icon = s.icon;
  return (
    <li>
      <Link href={s.href} aria-current={on ? "page" : undefined}>
        <span className="ico">
          <Icon size={26} />
        </span>
        {s.label}
        <Pending />
      </Link>
    </li>
  );
}

/** Reacción inmediata al tocar un enlace: barra de carga hasta que llega la sección. */
function Pending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden data-pending={pending ? "true" : undefined} className="nav-pending" />;
}

/** Compatibilidad: el icono de gema ilustrado. */
export const Gem = IcoGem;

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" fill="var(--brand)" />
      <path d="M14 38c6-10 12-10 18 0s12 10 18 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M14 24c6-10 12-10 18 0s12 10 18 0" stroke="#fff" strokeOpacity=".55" strokeWidth="6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
