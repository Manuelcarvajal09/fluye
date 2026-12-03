import { describe, expect, it } from "vitest";
import { dayPlan, themeFor, TRACKED, WEEK_THEMES } from "@/lib/study-plan";

const base = { weekday: 1, hour: 8, paradaHref: "/leccion/x", due: 12, newToday: 0, reviewsToday: 0, journalDone: false, tracked: [] as string[] };

describe("plan de estudio", () => {
  it("cada día de la semana tiene un tema distinto", () => {
    expect(new Set(WEEK_THEMES.map((t) => t.short)).size).toBe(7);
    expect(themeFor(1).short).toBe("Gramática");
    expect(themeFor(5).short).toBe("Música");
  });
  it("por la mañana lo primero es tu parada", () => {
    const p = dayPlan(base);
    expect(p.next?.id).toBe("parada");
    expect(p.restUntilNight).toBe(false);
  });
  it("hecha la parada en la mañana, sugiere seguir en la noche; en la noche toca repasar", () => {
    expect(dayPlan({ ...base, newToday: 5 }).restUntilNight).toBe(true);
    const noche = dayPlan({ ...base, newToday: 5, hour: 20 });
    expect(noche.next?.id).toBe("repaso");
    expect(noche.next?.href).toBe("/sesion?repaso=1");
  });
  it("sin repasos pendientes sigue el tema, luego la charla y el diario", () => {
    const p = dayPlan({ ...base, newToday: 5, due: 0, hour: 20 });
    expect(p.next?.id).toBe("tema");
    expect(p.next?.href).toBe("/practicar/gramatica");
    expect(dayPlan({ ...base, newToday: 5, due: 0, hour: 20, tracked: ["tema"] }).next?.id).toBe("charla");
    const todo = dayPlan({ ...base, newToday: 5, due: 0, tracked: ["tema", "charla"], journalDone: true });
    expect(todo.next).toBeNull();
    expect(todo.done).toBe(5);
  });
  it("el tema y la charla se marcan al estar en su página", () => {
    expect(TRACKED.tema!("/practicar/gramatica/articulos", 1)).toBe(true);
    expect(TRACKED.tema!("/musica", 1)).toBe(false);
    expect(TRACKED.charla!("/charla", 3)).toBe(true);
  });
});
