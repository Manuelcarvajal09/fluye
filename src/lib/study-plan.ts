/**
 * Plan de estudio diario y semanal: la app te dice «qué toca ahora» sin que tengas que pensarlo.
 * Cada día tiene cinco pasos en orden (mañana → noche → cierre) y un tema distinto según el día de la semana,
 * para que en una semana pases por gramática, inglés real, series, conversación, música, misiones y lectura.
 */
/** Versión del recorrido de bienvenida: si sube, quien vio la anterior lo vuelve a ver una vez. */
export const TOUR_V = 2;

export type StepId = "parada" | "repaso" | "tema" | "charla" | "diario";
export type Theme = { short: string; /** Para la franja de la semana (cabe en un móvil). */ tag: string; title: string; href: string; why: string };

/** Tema de cada día (0 = domingo). */
export const WEEK_THEMES: Theme[] = [
  { short: "Lectura", tag: "Leer", title: "Una lectura tranquila", href: "/lecturas", why: "Domingo ligero: lees algo corto y repasas sin presión." },
  { short: "Gramática", tag: "Gramát.", title: "Una lección de gramática", href: "/practicar/gramatica", why: "Empiezas la semana ordenando una regla que vas a usar todos los días." },
  { short: "Inglés real", tag: "Slang", title: "Slang y phrasal verbs", href: "/biblioteca?tag=real", why: "Lo que de verdad dice la gente en Canadá y EE. UU." },
  { short: "Series", tag: "Series", title: "Una escena de serie", href: "/series", why: "Entrenas el oído con inglés a velocidad real." },
  { short: "Conversación", tag: "Hablar", title: "Una conversación guiada", href: "/practicar/roleplay", why: "Practicas situaciones reales: hablar por teléfono, pedir, preguntar." },
  { short: "Música", tag: "Música", title: "Una canción", href: "/musica", why: "Vocabulario que se te pega sin darte cuenta." },
  { short: "Misión", tag: "Misión", title: "Una misión por tema", href: "/rutas", why: "Súper, médico, trabajo…: el inglés de tu vida diaria en Canadá." },
];

export type PlanStep = { id: StepId; label: string; hint: string; href: string; done: boolean; when: "mañana" | "noche" | "cierre" };

export const themeFor = (weekday: number) => WEEK_THEMES[((weekday % 7) + 7) % 7];

/** Pasos que se marcan solos al pasar un rato en su página (los demás se comprueban con tus datos). */
export const TRACKED: Partial<Record<StepId, (path: string, weekday: number) => boolean>> = {
  tema: (path, wd) => path.startsWith(themeFor(wd).href.split("?")[0]),
  charla: (path) => path.startsWith("/charla"),
};

export function dayPlan(o: { weekday: number; hour: number; paradaHref: string; due: number; newToday: number; reviewsToday: number; journalDone: boolean; tracked: string[] }) {
  const t = themeFor(o.weekday);
  const sunday = o.weekday === 0;
  const steps: PlanStep[] = [
    { id: "parada", label: sunday ? "Tu parada (opcional)" : "Tu parada del camino", hint: "Palabras nuevas + repaso", href: o.paradaHref, done: o.newToday > 0 || (sunday && o.reviewsToday > 0), when: "mañana" },
    { id: "repaso", label: "Repasar", hint: o.due > 0 ? `${o.due} pendientes · sin perder vidas` : "Todo al día", href: o.due > 0 ? "/sesion?repaso=1" : "/repaso", done: o.due === 0, when: "noche" },
    { id: "tema", label: t.title, hint: `Tema del día: ${t.short}`, href: t.href, done: o.tracked.includes("tema"), when: "noche" },
    { id: "charla", label: "Platica con tu mascota", hint: "5 minutos en inglés", href: "/charla", done: o.tracked.includes("charla"), when: "cierre" },
    { id: "diario", label: "Registra tu día", hint: "Sus 1–2 preguntas", href: "/diario", done: o.journalDone, when: "cierre" },
  ];
  const next = steps.find((s) => !s.done) ?? null;
  // Por la mañana, si ya hiciste tu parada, lo demás puede esperar a la noche (se sugiere, no se obliga).
  const restUntilNight = !!next && next.id !== "parada" && o.hour < 17 && steps[0].done;
  return { theme: t, steps, next, done: steps.filter((s) => s.done).length, restUntilNight };
}
