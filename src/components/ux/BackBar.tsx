"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Settings, X } from "lucide-react";

/**
 * «¿Cómo vuelvo?» con la misma respuesta en toda la app: las pantallas que no son pestaña llevan arriba una flecha a su
 * sección madre (la que se ve encendida en la barra de abajo). Las cuatro pestañas (Inicio, Practicar, Amigos, Progreso)
 * no la llevan: ya son la raíz. El perfil se abre como hoja (desde tu mascota) y se cierra con ✕, como en Duolingo:
 * vuelve a la pantalla desde la que lo abriste, aunque en medio hayas entrado a Ajustes o al Armario.
 * Las pantallas de detalle que ya traen su propia flecha (una lección, una palabra, un sonido…) no se tocan aquí.
 */
const BACK = "back";
const PARENT: Record<string, { href: string; label: string }> = {
  "/mapa": { href: "/hoy", label: "Inicio" },
  "/practicar": { href: "/explorar", label: "Practicar" },
  "/biblioteca": { href: "/explorar", label: "Practicar" },
  "/palabras": { href: "/explorar", label: "Practicar" },
  "/musica": { href: "/explorar", label: "Practicar" },
  "/noticias": { href: "/explorar", label: "Practicar" },
  "/series": { href: "/explorar", label: "Practicar" },
  "/sonidos": { href: "/explorar", label: "Practicar" },
  "/rutas": { href: "/explorar", label: "Practicar" },
  "/repaso": { href: "/explorar", label: "Practicar" },
  "/diario": { href: "/explorar", label: "Practicar" },
  "/charla": { href: "/explorar", label: "Practicar" },
  "/lecturas": { href: "/explorar", label: "Practicar" },
  "/ligas": { href: "/amigos?tab=liga", label: "Liga" },
  "/armario": { href: "/perfil", label: "Perfil" },
  // A la tienda se llega desde las gemas (en cualquier pantalla): «volver» regresa a donde estabas.
  "/tienda": { href: BACK, label: "Volver" },
  "/ajustes": { href: "/perfil", label: "Perfil" },
  "/admin": { href: "/perfil", label: "Perfil" },
};

/** Ruta madre de una ruta (exportada para las pruebas). */
export function parentOf(path: string) {
  if (PARENT[path]) return PARENT[path];
  if (/^\/series\/[^/]+$/.test(path)) return { href: "/series", label: "Series" };
  return null;
}

export function BackBar() {
  const path = usePathname();
  const router = useRouter();
  // El perfil lleva su ✕ y su engrane dentro de su tarjeta (ProfileCorners).
  if (path === "/perfil") return null;
  const p = parentOf(path);
  if (!p) return null;
  const arrow = <ArrowLeft size={20} strokeWidth={2.8} aria-hidden />;
  return (
    <div className="back-bar">
      {p.href === BACK ? (
        <Link href="/hoy" className="back-link" onClick={(e) => {
            // Con historial dentro de la app, regresa a donde estabas; si abriste el enlace directo, va a Inicio.
            let inApp = false;
            try {
              inApp = history.length > 1 && !!sessionStorage.getItem("fluye:inapp");
            } catch {}
            if (inApp) (e.preventDefault(), router.back());
          }}>
          {arrow} {p.label}
        </Link>
      ) : (
        <Link href={p.href} className="back-link">
          {arrow} {p.label}
        </Link>
      )}
    </div>
  );
}

/** Perfil, Ajustes, Armario, Tienda y Admin: la «familia» del perfil. Salir del perfil es volver a lo que había antes de ella. */
export const PROFILE_FAMILY = /^\/(perfil|ajustes|armario|tienda|admin)(\/|\?|$)/;
export const PROFILE_FROM = "fluye:perfil-desde";

/** ✕ (arriba a la izquierda) y engrane (arriba a la derecha), dentro de la tarjeta del perfil. */
export function ProfileCorners() {
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        className="back-close profile-corner is-left"
        aria-label="Cerrar perfil"
        onClick={() => {
          let to = "/hoy";
          try {
            to = sessionStorage.getItem(PROFILE_FROM) || "/hoy";
          } catch {}
          router.push(to);
        }}
      >
        <X size={24} strokeWidth={3} aria-hidden />
      </button>
      <Link href="/ajustes" className="back-close profile-corner is-right" aria-label="Ajustes">
        <Settings size={22} strokeWidth={2.6} aria-hidden />
      </Link>
    </>
  );
}
