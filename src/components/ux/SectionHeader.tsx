import type { ReactNode } from "react";
import { ART } from "@/generated/ux-art/cab";
import { UxArt } from "./art";

export type HeaderArt = "progreso" | "repaso" | "pronunciacion" | "biblioteca" | "musica" | "ajustes" | "vocabulario" | "ligas" | "diario" | "lecturas" | "explorar" | "amigos" | "entrevistas" | "noticias" | "conversaciones" | "series" | "gramatica" | "misiones" | "viaje" | "corrige";

/**
 * Cabecera ilustrada de sección. En escritorio el título va sobre la zona libre izquierda del dibujo;
 * en móvil va encima (el dibujo móvil apenas deja margen). La descripción siempre va debajo.
 * `compact`: en móvil solo el título (sin dibujo), para pantallas donde lo de abajo es lo importante.
 */
export function SectionHeader({ art, title, children, compact = false }: { art: HeaderArt; title: ReactNode; children?: ReactNode; compact?: boolean }) {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="font-display text-4xl font-extrabold sm:sr-only">{title}</h1>
      <div className={`section-header ux-anim ux-cab-${art} ${compact ? "max-sm:hidden" : ""}`}>
        {/* Con versión oscura propia (tanda L), el CSS muestra la del modo activo; sin ella, la clara sigue el tema por sus colores. */}
        <UxArt svg={ART[`cab-${art}-escritorio`]} className={`section-header-art max-sm:hidden ${ART[`cab-${art}-escritorio-oscuro`] ? "ux-light" : ""}`} />
        <UxArt svg={ART[`cab-${art}-movil`]} className={`section-header-art sm:hidden ${ART[`cab-${art}-movil-oscuro`] ? "ux-light" : ""}`} />
        {ART[`cab-${art}-escritorio-oscuro`] && <UxArt svg={ART[`cab-${art}-escritorio-oscuro`]} className="section-header-art ux-dark ux-desk" />}
        {ART[`cab-${art}-movil-oscuro`] && <UxArt svg={ART[`cab-${art}-movil-oscuro`]} className="section-header-art ux-dark ux-mob" />}
        <p aria-hidden className="section-header-title max-sm:hidden">
          {title}
        </p>
      </div>
      {children}
    </header>
  );
}
