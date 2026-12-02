"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Settings, X } from "lucide-react";

/**
 * «¿Cómo vuelvo?» con la misma respuesta en toda la app: las pantallas que no son pestaña llevan arriba una flecha a su
 * sección madre (la que se ve encendida en la barra de abajo). Las cuatro pestañas (Inicio, Practicar, Amigos, Progreso)
 * no la llevan: ya son la raíz. El perfil se abre como hoja (desde tu mascota) y se cierra con ✕, como en Duolingo.
 * Las pantallas de detalle que ya traen su propia flecha (una lección, una palabra, un sonido…) no se tocan aquí.
 */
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
  "/lecturas": { href: "/explorar", label: "Practicar" },
  "/ligas": { href: "/amigos?tab=liga", label: "Liga" },
  "/tienda": { href: "/perfil", label: "Perfil" },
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
  if (path === "/perfil") {
    return (
      <div className="back-bar">
        <button
          type="button"
          className="back-close"
          aria-label="Cerrar perfil"
          onClick={() => {
            // Vuelve a donde estabas; si el perfil se abrió directo (sin historial), a Inicio.
            if (window.history.length > 1) router.back();
            else router.push("/hoy");
          }}
        >
          <X size={24} strokeWidth={3} aria-hidden />
        </button>
        <Link href="/ajustes" className="back-close" aria-label="Ajustes">
          <Settings size={22} strokeWidth={2.6} aria-hidden />
        </Link>
      </div>
    );
  }
  const p = parentOf(path);
  if (!p) return null;
  return (
    <div className="back-bar">
      <Link href={p.href} className="back-link">
        <ArrowLeft size={20} strokeWidth={2.8} aria-hidden /> {p.label}
      </Link>
    </div>
  );
}
