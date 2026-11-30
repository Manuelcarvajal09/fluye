import art from "../../content/lists/word-art.json";

/** Imagen (emoji) de una palabra del vocabulario esencial por id de ítem o de catálogo; undefined si no se dibuja. */
const ART = art as Record<string, string>;
export const artOf = (id: string): string | undefined => ART[id];
