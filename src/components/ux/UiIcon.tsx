import type { ReactNode } from "react";
import icons from "../../../content/lists/ui-icons.json";

const HAS = new Set(icons as string[]);

/**
 * Icono de interfaz dibujado con código (scripts/arte/iconos-svg → public/ui/iconos). Si todavía no existe el dibujo
 * de ese id, muestra el icono vectorial de siempre. Decorativo: el texto accesible va en el elemento que lo contiene.
 */
export function UiIcon({ id, size = 48, fallback }: { id: string; size?: number; fallback: ReactNode }) {
  if (!HAS.has(id)) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- icono local pequeño, ya optimizado
  return <img src={`/ui/iconos/${id}.webp`} alt="" width={size} height={size} loading="lazy" decoding="async" />;
}
