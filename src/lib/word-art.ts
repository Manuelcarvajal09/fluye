import art from "../../content/lists/word-art.json";
import img from "../../content/lists/word-img.json";

/** Imagen (emoji) de una palabra del vocabulario esencial por id de ítem o de catálogo; undefined si no se dibuja. */
const ART = art as Record<string, string>;
export const artOf = (id: string): string | undefined => ART[id];

/** Ilustración propia (Codex, tandas N): ruta pública si existe para ese id; tiene prioridad sobre el emoji. */
const IMG = img as Record<string, string>;
export const imgOf = (id: string): string | undefined => (IMG[id] ? `/ui/palabras/${IMG[id]}.webp` : undefined);
