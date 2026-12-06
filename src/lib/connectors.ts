// Conectores: grupos por función (content/connectors/connectors.json) que apuntan a ítems de content/items.
// Sin dependencias del servidor: lo usan la sesión diaria, la página de conectores y las pruebas.
import groupsJson from "@/generated/connectors.json";

export type Spot = "start" | "mid" | "end";
export type ConnectorEntry = { id: string; alt: string[]; spot: Spot };
export type ConnectorGroup = { id: string; label: string; short: string; why: string; color: string; entries: ConnectorEntry[] };

export const CONNECTOR_GROUPS = groupsJson as ConnectorGroup[];

const groupById = new Map<string, ConnectorGroup>();
const entryById = new Map<string, ConnectorEntry>();
for (const g of CONNECTOR_GROUPS) for (const e of g.entries) (groupById.set(e.id, g), entryById.set(e.id, e));

export const CONNECTOR_IDS = new Set(entryById.keys());
export const isConnector = (id: string) => CONNECTOR_IDS.has(id);
export const connectorGroup = (id: string) => groupById.get(id);
export const connectorEntry = (id: string) => entryById.get(id);

/**
 * Orden de aprendizaje: por turnos entre grupos (el 1.º de cada función, luego el 2.º…), así lo primero que aprendes
 * ya cubre sumar, contrastar, causa, resultado, tiempo… Dentro de cada grupo el JSON va de más a menos frecuente.
 */
export const CONNECTOR_ORDER: string[] = (() => {
  const out: string[] = [];
  const max = Math.max(...CONNECTOR_GROUPS.map((g) => g.entries.length));
  for (let i = 0; i < max; i++) for (const g of CONNECTOR_GROUPS) if (g.entries[i]) out.push(g.entries[i].id);
  return out;
})();

/** ¿La sesión diaria debe meter conectores nuevos? De A2 a C1 (índices 1–4): es donde más rinden. */
export const connectorsForLevel = (userLevel: number) => userLevel >= 1 && userLevel <= 4;

/** Cuántos conectores nuevos entran en una sesión con `newCount` expresiones nuevas: 1, o 2 si la sesión es grande. */
export const connectorSlots = (newCount: number) => (newCount >= 6 ? 2 : newCount >= 2 ? 1 : 0);

/**
 * Franja de nivel para conectores nuevos: igual que el resto, pero desde B1 se aceptan también los de A2
 * (at least, instead of, first of all… se usan a cualquier nivel y suelen faltar). Nunca A1 desde B1.
 */
export function allowsNewConnector(userLevel: number, levelIdx: number) {
  const hi = userLevel + 1;
  const lo = userLevel >= 2 ? 1 : 0;
  return levelIdx <= hi && levelIdx >= lo;
}
