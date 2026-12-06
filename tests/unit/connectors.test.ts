import { describe, expect, it } from "vitest";
import items from "@/generated/items.json";
import { CONNECTOR_GROUPS, CONNECTOR_IDS, CONNECTOR_ORDER, allowsNewConnector, connectorSlots, connectorsForLevel } from "@/lib/connectors";
import { buildRound, gapOf, makeDrill, type Cx } from "@/lib/connector-drills";
import { sentences } from "@/lib/audio/key";

type It = { id: string; term: string; es: string; level: string; note?: string; ex: { en: string; es: string }[] };
const byId = new Map((items as It[]).map((i) => [i.id, i]));
const all: Cx[] = CONNECTOR_GROUPS.flatMap((g) =>
  g.entries.map((e) => {
    const it = byId.get(e.id)!;
    return { id: it.id, term: it.term, es: it.es, alt: e.alt, note: it.note, level: it.level, group: { id: g.id, label: g.label, short: g.short, color: g.color }, ex: it.ex };
  }),
);
// Generador pseudoaleatorio fijo: pruebas repetibles.
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

describe("conectores: registro", () => {
  it("todos los conectores existen, con traducciones y ejemplos de un solo [corchete]", () => {
    expect(all.length).toBeGreaterThanOrEqual(100);
    for (const c of all) {
      expect(byId.has(c.id), c.id).toBe(true);
      expect(c.alt.length, c.id).toBeGreaterThan(0);
      for (const x of c.ex) expect(x.en.match(/\[/g)?.length, `${c.id}: ${x.en}`).toBe(1);
    }
  });
  it("el orden de la sesión los recorre todos, sin repetir, empezando por los más usados de cada función", () => {
    expect(new Set(CONNECTOR_ORDER).size).toBe(CONNECTOR_ORDER.length);
    expect(new Set(CONNECTOR_ORDER)).toEqual(CONNECTOR_IDS);
    expect(CONNECTOR_ORDER.slice(0, CONNECTOR_GROUPS.length)).toEqual(CONNECTOR_GROUPS.map((g) => g.entries[0].id));
  });
  it("entran en la sesión de A2 a C1 y en cantidad proporcional a lo nuevo", () => {
    expect([0, 1, 2, 3, 4, 5].map(connectorsForLevel)).toEqual([false, true, true, true, true, false]);
    expect([0, 1, 2, 5, 6, 10].map(connectorSlots)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(allowsNewConnector(1, 2)).toBe(true); // A2 ve B1
    expect(allowsNewConnector(1, 3)).toBe(false); // pero no B2
    expect(allowsNewConnector(3, 0)).toBe(false); // B2 ya no recibe A1
  });
});

describe("conectores: ejercicios", () => {
  it("gapOf quita el conector y deja la frase completa para el audio", () => {
    expect(gapOf("We moved out [because] the rent was too high.")).toEqual({ answer: "because", gapped: "We moved out _____ the rent was too high.", full: "We moved out because the rent was too high." });
  });
  it("cada ejercicio tiene 4 opciones distintas y una sola correcta; en «completar» y «cómo se dice» los distractores son de otra función", () => {
    const rnd = seeded(7);
    for (const c of all)
      for (const kind of ["gap", "meaning", "reverse", "role", "listen"] as const) {
        const d = makeDrill(kind, c, all, rnd);
        expect(d.options.length, `${kind} ${c.id}`).toBe(4);
        expect(new Set(d.options.map((o) => o.toLowerCase())).size, `${kind} ${c.id}: ${d.options}`).toBe(4);
        expect(d.answer).toBeGreaterThanOrEqual(0);
        if (kind === "gap" || kind === "reverse") {
          // Ningún distractor (con cualquiera de sus sentidos) pertenece a la función de la respuesta.
          for (const o of d.options.filter((_, i) => i !== d.answer)) {
            const groups = all.filter((x) => x.term.toLowerCase() === o.toLowerCase()).map((x) => x.group.id);
            expect(groups, `${c.id} vs ${o}`).not.toContain(c.group.id);
          }
        }
        if (kind === "gap") expect(d.prompt).toContain("_____");
      }
  });
  it("una ronda tiene 10 ejercicios y nunca el mismo conector dos veces seguidas", () => {
    const rnd = seeded(42);
    const focus = all.slice(0, 6);
    const r = buildRound(focus, all, 10, rnd);
    expect(r).toHaveLength(10);
    for (let i = 1; i < r.length; i++) expect(r[i].cx.id).not.toBe(r[i - 1].cx.id);
    expect(buildRound([], all)).toEqual([]);
  });
});

describe("lecturas: frases para el audio HD", () => {
  it("parte un párrafo en frases sin perder texto", () => {
    const p = "Food is great. Is it cheap? Yes! It's “the best” (really).";
    expect(sentences(p)).toEqual(["Food is great.", "Is it cheap?", "Yes!", "It's “the best” (really)."]);
    expect(sentences("No final dot")).toEqual(["No final dot"]);
  });
});
