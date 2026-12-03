import type { Route } from "./types";

/**
 * Las misiones por tema, ordenadas por para qué te sirven. Las entrevistas (por puesto y la general) no van aquí:
 * tienen su propia sección en Practicar › Hablar › Entrevistas de trabajo, para que no aparezcan en dos sitios.
 */
export const ROUTE_GROUPS = [
  { id: "diaria", title: "Vida diaria", routes: ["en-casa", "super", "cafe", "transporte", "direcciones", "vivienda", "invierno"] },
  { id: "salud", title: "Salud y emergencias", routes: ["medico", "urgencias-medicas", "robo-y-policia"] },
  { id: "gente", title: "Gente, viajes y ocio", routes: ["amistades", "navidad", "aeropuerto", "series-noticias"] },
  { id: "trabajo", title: "En el trabajo", routes: ["reuniones", "sistemas", "biologia"] },
] as const;

export const isInterview = (r: { id: string }) => r.id.startsWith("entrevista");

/** Grupos con sus misiones; lo que no esté en ningún grupo (una misión nueva) cae en «Más misiones». */
export function groupRoutes(all: Route[]) {
  const byId = new Map(all.filter((r) => !isInterview(r)).map((r) => [r.id, r]));
  const used = new Set<string>();
  const groups: { id: string; title: string; routes: Route[] }[] = ROUTE_GROUPS.map((g) => ({
    id: g.id,
    title: g.title,
    routes: g.routes.flatMap((id) => {
      const r = byId.get(id);
      if (!r) return [];
      used.add(id);
      return [r];
    }),
  }));
  const rest = [...byId.values()].filter((r) => !used.has(r.id));
  if (rest.length) groups.push({ id: "mas", title: "Más misiones", routes: rest });
  return groups.filter((g) => g.routes.length);
}
