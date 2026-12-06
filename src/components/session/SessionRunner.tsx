"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { X, Check, Languages, Lightbulb } from "lucide-react";
import { IcoBoost, IcoBolt, IcoFlame, IcoHeart, IcoShield, IcoTarget } from "../Icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { GradedStep, Step, Mode } from "@/lib/types";
import { TYPE_LABEL, bracketed, plain } from "@/lib/types";
import { gradeBest } from "@/lib/answer";
import { speak, stopSpeaking } from "@/lib/audio/tts";
import { AudioButton, Bar, Highlight, TypeChip } from "../ui";
import { MyMascot, useLook } from "../Coach";
import { Confetti } from "../Confetti";
import { Burst, FloatUp } from "../Burst";
import { Celebration } from "../ux/Celebration";
import { quoteOfDay } from "@/lib/quotes";
import { wearOf } from "@/lib/look";
import { playSfx } from "@/lib/audio/sfx";
import { artOf, imgOf } from "@/lib/word-art";
import { correctSay, doneSay, wrongSay, type Say } from "@/lib/motivation";
import { levelFromXp, levelTitle } from "@/lib/game";
import { SpeakPanel, type SpeakResult } from "../SpeakPanel";
import { classifyError, ERROR_LABEL, newAttemptId, type ErrorCategory } from "@/lib/grading";
import { postReview } from "@/lib/review-queue";
import { Gem } from "../Nav";
import { useCelebrations } from "../Coach";
import { RepairStep, TaskStep } from "./MissionSteps";
import { ListenStory } from "./ListenStory";
import { Dictation, MatchPairs, OpsHint, WhyPanel, WordBank, WordDiff, type SentenceResult, type Why } from "./Exercises";
import type { WordOp } from "@/lib/answer";
import type { Alt, Item } from "@/lib/types";
import { readSavedSession, SAVE_KEY, type Saved, type SessionMeta } from "@/lib/sessionSave";

type Grade = 1 | 2 | 3 | 4;
type Feedback = { ok: boolean; grade: Grade; correctText?: string; note?: string; close?: boolean; say?: Say; revealed?: boolean; kind?: "graded" | "self"; given?: string; why?: Why; ops?: WordOp[] } | null;

/** Explicación de «¿por qué?» con los datos del propio ítem (y de la opción elegida, si fue otra). */
function whyFor(item: Item, ex?: { en: string; es: string }, picked?: Alt): Why {
  const x = item as Item & { errors_es?: string; confuse?: string[] };
  return { term: item.term, meaning: item.es, def: item.def, note: item.note, errors: x.errors_es, confuse: x.confuse, picked, ex: ex ? { en: plain(ex.en), es: ex.es } : undefined };
}
type Toast = { id: number; text: string; kind: "goal" | "mission" | "info" };
/** Al fallar: sin regaños. Se nombra la respuesta como algo que se aprende, no como un error que se castiga. */
const GENTLE = ["Casi. Así se dice:", "Buen intento. La respuesta es:", "Esta se aprende así:", "Aquí está la respuesta:"];

/**
 * «Ahora no puedo hablar»: durante una hora no hay ejercicios de voz. Los que queden se cambian por escribir la misma
 * frase (otra habilidad de la misma expresión), así la sesión no se salta pasos ni termina vacía.
 */
const NO_SPEAK_KEY = "fluye:sin-voz";
const NO_SPEAK_MS = 60 * 60 * 1000;
const noSpeakNow = () => {
  try {
    return Number(localStorage.getItem(NO_SPEAK_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
};
export const asWriting = (s: Step): Step => (s.kind === "speak" ? { kind: "prod", item: s.item, ex: s.ex, options: null, answer: bracketed(s.ex.en), isNew: s.isNew, format: "typed" } : s);

const HEARTS = 5;
type LifeNote = { id: number; kind: "lost" | "shielded" | "out" | "gained"; text: string };
/** true mientras se muestra la corrección: el personaje del enunciado baja a la barra de respuesta. */
const StepCtx = createContext<{ fb: Feedback; pos: number; total: number; combo: number; again?: number }>({ fb: null, pos: 1, total: 1, combo: 0 });
/** Qué dice el compañero al plantear cada tipo de ejercicio (una frase corta y accionable). */
const HINT: Record<string, string> = {
  "¿Qué significa?": "Elige el significado que mejor encaja.",
  Comprensión: "Piensa en lo que acabas de escuchar.",
  "Escucha: ¿qué expresión dice?": "Escucha con calma; puedes repetir el audio.",
  "Completa la frase": "Elige la expresión más natural.",
  "Escríbelo en inglés": "Escríbelo como lo dirías tú. Yo reviso.",
  "Dilo en voz alta": "Dilo en voz alta, a tu ritmo.",
  "Expresión nueva": "¡Una nueva! Escúchala y mira los ejemplos.",
};
const graded = (s: Step): s is GradedStep => "isNew" in s;
const modeOf = (s: GradedStep): Mode => s.kind as Mode;

export function SessionRunner({ initial, lessonId, streak: initialStreak, goal, dayXp: initialDayXp, totalXp, name, meta, resume = false, lives = HEARTS, shield = 0, boostUntil = null, unlimited = false, grace = false, practice = false }: { grace?: boolean; initial: Step[]; lessonId?: string; streak: number; goal: number; dayXp: number; totalXp: number; name: string; meta: SessionMeta; resume?: boolean; lives?: number; shield?: number; boostUntil?: string | null; unlimited?: boolean; practice?: boolean }) {
  // También respeta «Menos movimiento» de Ajustes (atributo data-motion en <html>), no solo el sistema.
  const appReduced = useSyncExternalStore(() => () => {}, () => document.documentElement.dataset.motion === "reduced", () => false);
  const reduce = useReducedMotion() || appReduced;
  const first = name.split(" ")[0] || undefined;
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [wrongRow, setWrongRow] = useState(0);
  const [answered, setAnswered] = useState(0);
  // Vidas de la cuenta: bajan con cada fallo (o se consume la protección), pero nunca bloquean el estudio.
  const [hearts, setHearts] = useState(lives);
  const [shieldOn, setShieldOn] = useState(shield > 0);
  const [lifeNote, setLifeNote] = useState<LifeNote | null>(null);
  const [lost, setLost] = useState(0);
  const [boosted] = useState(() => !!boostUntil && Date.parse(boostUntil) > Date.now());
  const note = useCallback((kind: LifeNote["kind"], text: string) => {
    const id = Math.random();
    setLifeNote({ id, kind, text });
    setTimeout(() => setLifeNote((n) => (n?.id === id ? null : n)), 3200);
  }, []);
  const [milestone, setMilestone] = useState<number | null>(null);
  const [queue, setQueue] = useState<Step[]>(initial);
  const [i, setI] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  // Al corregir, la barra de abajo no debe tapar la opción elegida ni la correcta: se suben por encima de ella.
  useEffect(() => {
    if (!feedback) return;
    const id = requestAnimationFrame(() => {
      const dock = document.querySelector<HTMLElement>(".feedback-dock");
      const opts = [...document.querySelectorAll<HTMLElement>(".option[data-state='right'], .option[data-state='wrong']")];
      if (!dock || !opts.length) return;
      const bottom = Math.max(...opts.map((o) => o.getBoundingClientRect().bottom));
      const over = bottom - dock.getBoundingClientRect().top + 12;
      if (over > 0) window.scrollBy({ top: over, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [feedback]);
  const [xp, setXp] = useState(0);
  const [dayXp, setDayXp] = useState(initialDayXp);
  const [streak, setStreak] = useState(initialStreak);
  const [stats, setStats] = useState({ right: 0, total: 0, learned: 0 });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [errs, setErrs] = useState<Partial<Record<ErrorCategory, number>>>({});
  const [gems, setGems] = useState(0);
  const [lessonScore, setLessonScore] = useState({ right: 0, total: 0 });
  const requeued = useRef(new Set<string>());
  const [again, setAgain] = useState(0);
  const submitted = useRef(new Set<string>());
  const started = useRef(0);
  const pending = useRef<Promise<unknown>[]>([]);
  // La lección se fija al montar: si el servidor vuelve a renderizar con otra, no debe cambiar aquí.
  const lesson = useRef(lessonId);
  const finished = useRef(false);
  const sessionMeta = useRef(meta);
  const [shownMeta, setShownMeta] = useState(meta);

  // Reanudar una sesión interrumpida (recarga, cierre de pestaña, sin conexión).
  useEffect(() => {
    if (!resume) return;
    const saved = readSavedSession();
    if (!saved) return;
    sessionMeta.current = saved.meta;
    lesson.current = saved.lessonId;
    /* eslint-disable react-hooks/set-state-in-effect -- restaurar estado guardado una sola vez al montar */
    setShownMeta(saved.meta);
    setQueue(saved.queue);
    setI(saved.i);
    setXp(saved.xp);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [resume]);

  // Si hace poco dijiste «Ahora no puedo hablar», los ejercicios de voz llegan como de escritura.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage solo existe en el navegador
    if (noSpeakNow()) setQueue((q) => (q.some((s) => s.kind === "speak") ? q.map(asWriting) : q));
  }, []);

  // Registro de la sesión (idempotente por id) para contar sesiones y constancia.
  useEffect(() => {
    const m = sessionMeta.current;
    void fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: m.id, kind: m.kind, missionId: m.trackId, minutes: m.minutes, steps: initial.length }) }).catch(() => {});
  }, [initial.length]);

  const step = queue[i];
  const done = i >= queue.length;

  // Progreso real de la sesión: se envía al ocultar/cerrar la página y al salir, para que una sesión a medias cuente como tal.
  const progressRef = useRef({ i: 0, n: 0 });
  useEffect(() => {
    progressRef.current = { i, n: queue.length };
  }, [i, queue.length]);
  useEffect(() => {
    const send = () => {
      const { i: done, n } = progressRef.current;
      if (!done || finished.current) return;
      const m = sessionMeta.current;
      const body = JSON.stringify({ id: m.id, kind: m.kind, minutes: m.minutes, steps: n, done });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/session", new Blob([body], { type: "application/json" }));
    };
    const onHide = () => document.visibilityState === "hidden" && send();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", send);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, []);

  useEffect(() => {
    try {
      if (i >= queue.length) localStorage.removeItem(SAVE_KEY);
      else if (i > 0) localStorage.setItem(SAVE_KEY, JSON.stringify({ meta: sessionMeta.current, queue, i, xp, lessonId: lesson.current, savedAt: Date.now() } satisfies Saved));
    } catch {}
  }, [i, queue, xp]);
  const progress = queue.length ? i / queue.length : 1;

  useEffect(() => {
    started.current = Date.now();
    return () => {
      stopSpeaking();
    };
  }, [i]);

  const toast = useCallback((text: string, kind: Toast["kind"]) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  /** Envía la calificación a FSRS. No bloquea la interfaz. */
  const submit = useCallback(
    (s: GradedStep, grade: Grade, ok: boolean, fb?: Feedback) => {
      const ms = Date.now() - started.current;
      const key = s.item.id + s.kind;
      // Un reintento dentro de la misma sesión es práctica: no vuelve a tocar FSRS ni suma puntos.
      if (submitted.current.has(key)) {
        setStats((st) => ({ ...st, right: st.right + (ok ? 1 : 0), total: st.total + 1 }));
        return;
      }
      submitted.current.add(key);
      const isNew = s.isNew && !requeued.current.has(key);
      const attemptId = newAttemptId();
      // Error útil por categoría (para micro-práctica y el cierre de la sesión).
      let category: ErrorCategory | null = null;
      if (!ok && fb?.kind !== "self") category = s.kind === "listen" ? "comprehension" : s.kind === "prod" && fb?.given ? classifyError(fb.correctText ?? "", fb.given) : "vocab";
      if (category) setErrs((e) => ({ ...e, [category!]: (e[category!] ?? 0) + 1 }));
      const errors = category ? [{ category, expected: fb?.correctText?.slice(0, 200), given: fb?.given?.slice(0, 200) }] : undefined;
      // Con red mala el repaso no se pierde: queda en el dispositivo y se reenvía solo (mismo attemptId, sin duplicar).
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- respuesta de /api/review
      const p = postReview<any>({ itemId: s.item.id, mode: modeOf(s), grade, correct: ok, isNew, ms, attemptId, firstTry: true, revealed: !!fb?.revealed, kind: fb?.kind ?? "graded", errors, ctx: practice ? "practice" : "lesson" }, () => toast("Sin conexión: guardamos este repaso y lo enviamos al volver la red.", "info"))
        .then((r) => {
          if (!r) return;
          setDayXp(r.dayXp);
          if (r.goalReached) {
            setStreak(r.streak);
            toast(`¡Meta diaria cumplida! Racha de ${r.streak} ${r.streak === 1 ? "día" : "días"} 🔥`, "goal");
          }
          for (const m of r.missions ?? []) toast(`Misión completada: ${m} (+20 XP)`, "mission");
          if (r.gained) setXp((x) => x + r.gained);
          if (r.gems) (setGems((g) => g + r.gems), playSfx("gem"));
          // El servidor manda: corrige la predicción local de vidas y protección.
          if (r.life) {
            setHearts(r.life.lives);
            setShieldOn(r.life.shield > 0);
          }
        })
        .catch(() => {});
      pending.current.push(p);
      setStats((st) => ({ right: st.right + (ok ? 1 : 0), total: st.total + 1, learned: st.learned + (s.isNew && s.kind === "recog" && !requeued.current.has(key) ? 1 : 0) }));
      // Lo fallado vuelve al final de la sesión (una vez), como en Anki "Again".
      // Lo fallado se repite al final, como mucho 3 veces por sesión: el resto vuelve en los repasos (la sesión no se alarga sin fin).
      if (grade === 1 && !requeued.current.has(key) && requeued.current.size < 3) {
        requeued.current.add(key);
        setAgain((n) => n + 1);
        failed.current.set(s.item.id, s.item);
        setQueue((q) => [...q, { ...s, isNew: false }]);
      }
    },
    [toast],
  );

  // Errores de la sesión: al final, una práctica breve de emparejar con ellos (no toca FSRS).
  const failed = useRef(new Map<string, Item>());
  const practiceAdded = useRef(false);
  const next = useCallback(() => {
    setFeedback(null);
    setI((n) => {
      if (n + 1 >= queue.length && !practiceAdded.current && failed.current.size >= 3) {
        practiceAdded.current = true;
        const pairs = [...failed.current.values()].slice(0, 6).map((it) => ({ id: it.id, en: it.term, es: it.es }));
        setQueue((q) => [...q, { kind: "match", pairs, title: "Repasa tus errores de hoy" }]);
      }
      return n + 1;
    });
  }, [queue.length]);

  const skipSpeaking = useCallback(() => {
    try {
      localStorage.setItem(NO_SPEAK_KEY, String(Date.now() + NO_SPEAK_MS));
    } catch {}
    setQueue((q) => q.map((s, k) => (k >= i ? asWriting(s) : s)));
    toast("Sin ejercicios de voz por 1 hora: este lo haces escribiendo.", "info");
  }, [i, toast]);

  /** Al terminar la sesión, guarda la lección (una sola vez). */
  useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    stopSpeaking();
    void fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: sessionMeta.current.id, kind: sessionMeta.current.kind, minutes: sessionMeta.current.minutes, done: queue.length, finished: true }) }).catch(() => {});
    if (lesson.current)
      void fetch("/api/lesson", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.current, score: lessonScore.total ? lessonScore.right / lessonScore.total : 1 }),
      }).catch(() => {});
  }, [done, lessonScore]);

  const handleAnswer = (ok: boolean, grade: Grade, extra?: Partial<NonNullable<Feedback>>) => {
    const nextCombo = ok ? combo + 1 : 0;
    const nextWrong = ok ? 0 : wrongRow + 1;
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    setWrongRow(nextWrong);
    setAnswered((a) => a + 1);
    // Predicción inmediata de la vida (el servidor la confirma al guardar). Las autoevaluaciones no restan.
    if (!ok && graded(step) && extra?.kind !== "self") {
      if (shieldOn) {
        setShieldOn(false);
        note("shielded", "Tu protección se consumió: conservas la vida.");
      } else if (!unlimited && !grace && !practice && hearts > 0) {
        setHearts(hearts - 1);
        setLost((n) => n + 1);
        note(hearts - 1 === 0 ? "out" : "lost", hearts - 1 === 0 ? "Te quedaste sin vidas. Puedes seguir: recupéralas repasando." : "−1 vida");
      }
    }
    const say = ok ? correctSay(nextCombo, first, answered, extra?.close) : wrongSay(nextWrong, first, answered);
    playSfx(ok ? (nextCombo >= 5 && nextCombo % 5 === 0 ? "streak" : "ok") : "bad");
    if (ok && nextCombo >= 5 && nextCombo % 5 === 0) {
      setMilestone(nextCombo);
      setTimeout(() => setMilestone((m) => (m === nextCombo ? null : m)), 2000);
    }
    setFeedback({ ok, grade, ...extra, say });
    if (step.kind === "question") setLessonScore((s2) => ({ right: s2.right + (ok ? 1 : 0), total: s2.total + 1 }));
  };

  // Sin ningún ejercicio respondido no hay nada que celebrar (ni 100 % de precisión).
  if (done && answered === 0)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <MyMascot mood="encourage" size={150} />
        <h1 className="text-3xl font-black">Esta vez no hubo ejercicios</h1>
        <p className="text-muted">No respondiste ninguno, así que no cuenta para tu meta ni tu racha. Cuando puedas, haz una sesión corta.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/sesion?min=5" className="btn btn-primary">
            Sesión de 5 min
          </Link>
          <Link href="/hoy" className="btn btn-ghost">
            Volver a Inicio
          </Link>
        </div>
      </main>
    );
  if (done) return <Finish xp={xp} stats={stats} streak={streak} dayXp={dayXp} goal={goal} totalXp={totalXp} name={first} bestCombo={bestCombo} errs={errs} gems={gems} meta={shownMeta} hearts={hearts} lost={lost} unlimited={unlimited} grace={grace} />;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pt-[max(env(safe-area-inset-top),1rem)] 2xl:max-w-3xl">
      <header className="ses-head flex items-center gap-3 py-2">
        <Link
          href="/hoy"
          aria-label="Salir de la sesión"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-text hover:bg-line"
          onClick={(e) => {
            // Si llegaste desde otra pantalla de la app (Practicar, Repaso, una misión…), vuelves a ella; si no, a Inicio.
            try {
              if (window.history.length > 1 && sessionStorage.getItem("fluye:inapp")) {
                e.preventDefault();
                window.history.back();
              }
            } catch {}
          }}
        >
          <X size={22} strokeWidth={2.6} aria-hidden />
        </Link>
        <Bar value={progress} max={1} label="Progreso de la sesión" className="h-3" />
        {combo >= 3 && (
          <span key={combo} className="animate-pop flex items-center gap-1 rounded-full bg-fire-soft px-2.5 py-1 text-sm font-black text-fire" aria-label={`${combo} aciertos seguidos`}>
            <IcoFlame size={20} className="flame" /> {combo}
          </span>
        )}
        <span className="relative flex items-center gap-0.5 font-black text-bad" aria-label={unlimited ? "Vidas ilimitadas" : `${hearts} vidas${shieldOn ? ", con protección" : ""}`}>
          <span key={`${hearts}-${lifeNote?.id ?? 0}`} className={lifeNote?.kind === "shielded" ? "stat-shield inline-flex" : lifeNote ? "heart-lost inline-flex" : "inline-flex"}>
            <IcoHeart size={24} className={hearts === 0 ? "opacity-40 grayscale" : ""} />
          </span>
          {unlimited ? "∞" : hearts}
          {/* Aviso de vida pegado al contador (antes flotaba sobre la pregunta y tapaba la respuesta). */}
          {lifeNote && (
            <span aria-live="polite" className="pointer-events-none absolute right-0 top-full z-50 mt-2">
              <span key={lifeNote.id} className={`life-toast w-max max-w-[15rem] shadow-card ${lifeNote.kind === "shielded" ? "bg-[var(--sky-soft)] text-text" : lifeNote.kind === "gained" ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>
                {lifeNote.kind === "shielded" ? <IcoShield size={18} /> : <IcoHeart size={18} />}
                {lifeNote.text}
              </span>
            </span>
          )}
          {shieldOn && (
            <span className="absolute -right-2 -top-2" aria-hidden>
              <IcoShield size={15} />
            </span>
          )}
        </span>
        {boosted && (
          <span className="boost-on flex items-center rounded-full bg-fire-soft px-1.5 py-0.5" role="img" title="Doble XP activo" aria-label="Doble XP activo">
            <IcoBoost size={20} />
          </span>
        )}
        <span key={xp} className={`flex items-center gap-0.5 font-black text-gold ${xp ? "bump" : ""}`} aria-label={`${xp} XP ganados`}>
          <IcoBolt size={24} /> {xp}
        </span>
        {gems > 0 && (
          <span key={`g${gems}`} className="gem-got flex items-center gap-0.5 font-black text-accent" aria-label={`${gems} gemas ganadas`}>
            <Gem size={20} /> {gems}
          </span>
        )}
      </header>

      {milestone && (
        <div aria-live="polite" className="banner-in pointer-events-none fixed left-1/2 top-20 z-50">
          <div className="relative flex items-center gap-2 rounded-3xl bg-fire px-5 py-3 text-xl font-black text-white shadow-card">
            <Burst kind="fire" count={14} spread={90} size={18} />
            <IcoFlame size={30} className="flame" /> ¡{milestone} seguidas!
          </div>
        </div>
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-pop relative flex items-center gap-3 rounded-2xl px-4 py-2 font-extrabold shadow-card ${t.kind === "goal" ? "bg-fire text-white" : t.kind === "info" ? "border-2 border-line bg-surface text-sm" : "bg-accent text-white"}`}>
            {t.kind !== "info" && <Burst kind={t.kind === "goal" ? "stars" : "mix"} count={12} spread={80} />}
            {t.kind === "goal" && <MyMascot mood="cheer" size={44} animate="hop" />}
            {t.text}
          </div>
        ))}
      </div>

      <main className="ses-main flex flex-1 flex-col pb-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={i}
            initial={reduce ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -40 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="flex flex-1 flex-col"
          >
            <StepCtx.Provider value={{ fb: feedback, pos: Math.min(i + 1, queue.length), total: queue.length, combo, again }}>
              <StepView step={step} feedback={feedback} onAnswer={handleAnswer} onNext={next} onSkipSpeak={skipSpeaking} />
            </StepCtx.Provider>
          </motion.div>
        </AnimatePresence>
      </main>

      {feedback && (
        <FeedbackBar
          fb={feedback}
          gradable={graded(step)}
          onContinue={(grade) => {
            if (graded(step)) submit(step, grade, feedback.ok, feedback);
            next();
          }}
        />
      )}
    </div>
  );
}

function StepView({ step, feedback, onAnswer, onNext, onSkipSpeak }: { step: Step; feedback: Feedback; onAnswer: (ok: boolean, grade: Grade, extra?: Partial<NonNullable<Feedback>>) => void; onNext: () => void; onSkipSpeak: () => void }) {
  switch (step.kind) {
    case "story":
      return <ListenStory lesson={step.lesson} onNext={onNext} label={`Escucha · ${step.lesson.level}`} />;
    case "question":
      return (
        <Choice
          title="Comprensión"
          prompt={<p className="text-2xl font-extrabold">{step.q.q}</p>}
          options={step.q.options}
          answer={step.q.answer}
          locked={!!feedback}
          onPick={(ok) => onAnswer(ok, ok ? 3 : 1, { correctText: step.q.options[step.q.answer], note: step.q.why_es })}
        />
      );
    case "intro":
      return <Intro step={step} onNext={onNext} />;
    case "repair":
      return <RepairStep phrases={step.phrases} onNext={onNext} />;
    case "task":
      return <TaskStep task={step.task} onNext={onNext} />;
    case "recog":
      return (
        <Choice
          title="¿Qué significa?"
          isNew={step.isNew}
          prompt={
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <AudioButton text={step.item.term} autoPlayKey={step.item.id} />
                <div>
                  <p className="text-3xl font-black">{step.item.term}</p>
                  {step.item.ipa && <p className="font-mono text-muted">{step.item.ipa}</p>}
                </div>
              </div>
              <p className="text-lg text-muted">
                <Highlight text={step.item.ex[0].en} />
              </p>
            </div>
          }
          options={step.options}
          answer={step.answer}
          locked={!!feedback}
          onPick={(ok, n) => onAnswer(ok, ok ? 3 : 1, { correctText: step.options[step.answer], why: whyFor(step.item, step.item.ex[0], step.alts?.[n]) })}
        />
      );
    case "match":
      return (
        <section className="flex flex-1 flex-col">
          <StepTitle>{step.title}</StepTitle>
          <p className="mb-4 text-sm text-muted">Práctica: une cada expresión con su significado. No cambia tu calendario de repasos.</p>
          <MatchPairs pairs={step.pairs} onDone={() => (playSfx("level"), onNext())} />
        </section>
      );
    case "listen":
      if (step.format === "dictation")
        return (
          <section className="flex flex-1 flex-col">
            <StepTitle isNew={step.isNew}>Escucha y escribe</StepTitle>
            {feedback && (
              <p className="mb-2 text-center text-lg">
                <Highlight text={step.ex.en} />
                <span className="mt-1 block text-base text-muted">{step.ex.es}</span>
              </p>
            )}
            <Dictation
              sentence={plain(step.ex.en)}
              locked={!!feedback}
              onGiveUp={() => onAnswer(false, 1, { correctText: plain(step.ex.en), revealed: true, why: whyFor(step.item, step.ex) })}
              onDone={(r: SentenceResult) => onAnswer(r.ok, r.grade, { correctText: plain(step.ex.en), close: r.close, given: r.given, ops: r.ops, note: r.note, why: whyFor(step.item, step.ex) })}
            />
          </section>
        );
      return (
        <Choice
          title="Escucha: ¿qué expresión dice?"
          isNew={step.isNew}
          prompt={
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="flex gap-3">
                <AudioButton text={plain(step.ex.en)} size="lg" autoPlayKey={step.item.id + "l"} />
                <AudioButton text={plain(step.ex.en)} size="lg" slow />
              </div>
              {feedback && (
                <p className="text-center text-lg">
                  <Highlight text={step.ex.en} />
                  <span className="mt-1 block text-base text-muted">{step.ex.es}</span>
                </p>
              )}
            </div>
          }
          options={step.options}
          answer={step.answer}
          locked={!!feedback}
          onPick={(ok, n) => onAnswer(ok, ok ? 3 : 1, { correctText: step.options[step.answer], why: whyFor(step.item, step.ex, step.alts?.[n]) })}
        />
      );
    case "prod":
      return <Produce step={step} feedback={feedback} onAnswer={onAnswer} />;
    case "speak":
      return <Speak step={step} feedback={feedback} onAnswer={onAnswer} onSkip={onSkipSpeak} />;
  }
}

function StepTitle({ children, isNew }: { children: React.ReactNode; isNew?: boolean }) {
  const { fb, pos, total, combo, again = 0 } = useContext(StepCtx);
  const look = useLook();
  const hint = typeof children === "string" ? HINT[children] : undefined;
  const mood = fb ? (fb.say?.mood ?? (fb.ok ? "cheer" : "oops")) : isNew ? "wow" : "happy";
  const line = fb ? (fb.say?.text ?? (fb.ok ? "¡Bien!" : "Casi. Mira la respuesta correcta.")) : hint;
  return (
    <div className="mb-4">
      <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted">
        Paso {pos} de {total}
        {again > 0 && <span className="text-xs font-bold">(+{again} {again === 1 ? "repaso" : "repasos"} de lo que fallaste)</span>}
        {isNew && <span className="chip bg-accent-soft text-accent">NUEVO</span>}
      </p>
      <h1 className="text-[1.6rem] font-black leading-tight sm:text-3xl">{children}</h1>
      {line && (
        <div className="mt-3 flex items-center gap-1">
          <span key={fb ? "r" : "q"} className={`speaker relative ${fb?.ok ? "mascot-hop" : ""}`}>
            {/* Celebración proporcional: más estrellas y más lejos cuanto más larga la racha de aciertos. */}
            {fb?.ok && <Burst kind={combo >= 5 ? "mix" : "stars"} count={8 + Math.min(combo, 10) * 2} spread={50 + Math.min(combo, 10) * 6} size={12 + Math.min(combo, 6)} />}
            {fb?.ok && combo >= 3 && (
              <span className="xp-pop" aria-hidden>
                ×{combo}
              </span>
            )}
            <MyMascot size={84} mood={mood} animate={fb ? "none" : "bob"} />
          </span>
          <p key={line} className={`speech min-w-0 text-[0.95rem] font-bold leading-snug ${fb ? (fb.ok ? "is-good" : "is-bad") : ""}`} {...(fb ? { role: "status" } : {})}>
            <span className="sr-only">{look.name} dice: </span>
            {line}
          </p>
        </div>
      )}
    </div>
  );
}

function Choice({ title, prompt, options, answer, locked, onPick, isNew }: { title: string; prompt: React.ReactNode; options: string[]; answer: number; locked: boolean; onPick: (ok: boolean, picked: number) => void; isNew?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = useCallback(
    (n: number) => {
      if (locked || picked !== null) return;
      setPicked(n);
      onPick(n === answer, n);
    },
    [locked, picked, onPick, answer],
  );
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const n = Number(e.key) - 1;
      if (n >= 0 && n < options.length && !(e.target instanceof HTMLInputElement)) pick(n);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [options.length, pick]);
  return (
    <section className="flex flex-1 flex-col">
      <StepTitle isNew={isNew}>{title}</StepTitle>
      <div className="question-card mb-4">{prompt}</div>
      <div className="mt-auto grid gap-3 pb-2 sm:mt-0">
        {options.map((o, n) => {
          const state = picked === null ? undefined : n === answer ? "right" : n === picked ? "wrong" : undefined;
          return (
            <button key={n} type="button" className={`option flex items-center gap-3 ${state === "wrong" ? "animate-shake" : ""}`} data-state={state} onClick={() => pick(n)} disabled={locked && picked === null}>
              <span className="option-n" aria-hidden>{n + 1}</span>
              <span className="min-w-0 flex-1">{o}</span>
              {state === "right" && <Check size={20} strokeWidth={3} aria-hidden className="shrink-0 text-good" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Intro({ step, onNext }: { step: Extract<Step, { kind: "intro" }>; onNext: () => void }) {
  const it = step.item;
  return (
    <section className="flex flex-1 flex-col">
      <StepTitle isNew>Expresión nueva</StepTitle>
      <article className="card flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <AudioButton text={it.term} autoPlayKey={it.id + "i"} />
          <div className="min-w-0 flex-1">
            <p className="text-3xl font-black leading-tight">{it.term}</p>
            <p className="flex flex-wrap items-center gap-2 text-muted">
              {it.ipa && <span className="font-mono">{it.ipa}</span>}
              <TypeChip type={it.type} />
              <span className="chip">{it.level}</span>
            </p>
          </div>
        </div>
        <p className="flex items-center gap-3 text-2xl font-extrabold text-brand-ink">
          {imgOf(it.id) ? (
            // eslint-disable-next-line @next/next/no-img-element -- ilustración de la palabra
            <img src={imgOf(it.id)} alt="" width={56} height={56} className="shrink-0" />
          ) : (
            artOf(it.id) && (
              <span className="text-4xl leading-none" aria-hidden>
                {artOf(it.id)}
              </span>
            )
          )}
          {it.es}
        </p>
        <p className="text-muted">
          <Languages size={16} className="mr-1 inline" aria-hidden />
          <span lang="en">{it.def}</span>
        </p>
        <ul className="flex flex-col gap-3">
          {it.ex.map((e, n) => (
            <li key={n} className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3">
              <AudioButton text={plain(e.en)} size="sm" />
              <div>
                <p lang="en" className="text-lg font-semibold">
                  <Highlight text={e.en} />
                </p>
                <p className="text-muted">{e.es}</p>
              </div>
            </li>
          ))}
        </ul>
        {it.note && (
          <p className="flex gap-2 rounded-2xl bg-fire-soft p-3 text-sm">
            <Lightbulb size={18} className="shrink-0 text-fire" aria-hidden /> {it.note}
          </p>
        )}
      </article>
      <button type="button" className="btn btn-primary mt-auto w-full sm:mt-6" onClick={onNext} autoFocus>
        ¡Entendido!
      </button>
    </section>
  );
}

function Produce({ step, feedback, onAnswer }: { step: Extract<Step, { kind: "prod" }>; feedback: Feedback; onAnswer: (ok: boolean, grade: Grade, extra?: Partial<NonNullable<Feedback>>) => void }) {
  const [value, setValue] = useState("");
  const reveal = feedback ? step.answer : undefined;
  const prompt = (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-bold text-muted">{step.ex.es}</p>
      <p lang="en" className="text-2xl font-bold leading-relaxed">
        <Highlight text={step.ex.en} hide reveal={reveal} />
      </p>
      <p className="text-sm text-muted">
        Pista: <b>{step.item.es}</b>
      </p>
    </div>
  );
  if (step.format === "build" && step.tiles)
    return (
      <section className="flex flex-1 flex-col">
        <StepTitle isNew={step.isNew}>Construye la frase en inglés</StepTitle>
        <div className="question-card mb-4">
          <p className="text-lg font-bold">{step.ex.es}</p>
          <p className="mt-1 text-sm text-muted">
            Usa <b lang="en">{step.item.term}</b> ({step.item.es}). Sobran dos palabras.
          </p>
        </div>
        <WordBank
          tiles={step.tiles}
          target={plain(step.ex.en)}
          locked={!!feedback}
          onDone={(r: SentenceResult) => {
            onAnswer(r.ok, r.grade, { correctText: plain(step.ex.en), close: r.close, given: r.given, ops: r.ops, note: r.note, why: whyFor(step.item, step.ex) });
            void speak(plain(step.ex.en));
          }}
        />
      </section>
    );
  if (step.options)
    return (
      <Choice
        title="Completa la frase"
        isNew={step.isNew}
        prompt={prompt}
        options={step.options}
        answer={step.options.indexOf(step.answer)}
        locked={!!feedback}
        onPick={(ok, n) => {
          onAnswer(ok, ok ? 3 : 1, { correctText: step.answer, why: whyFor(step.item, step.ex, step.alts?.[n]) });
          void speak(plain(step.ex.en));
        }}
      />
    );
  return (
    <section className="flex flex-1 flex-col">
      <StepTitle>Escríbelo en inglés</StepTitle>
      <div className="mb-6">{prompt}</div>
      <form
        className="mt-auto flex flex-col gap-3 sm:mt-0"
        onSubmit={(e) => {
          e.preventDefault();
          if (feedback) return;
          // Vale la expresión de la frase, la entrada del diccionario y sus sinónimos («have a good one» = «have a good day»).
          const { result: r, ops, note } = gradeBest(value, [step.answer, step.item.term, ...(step.item.syn ?? [])]);
          onAnswer(r !== "wrong", r === "exact" ? 3 : r === "close" ? 2 : 1, { correctText: step.answer, close: r === "close", given: value, ops: r === "exact" ? undefined : ops, note, why: whyFor(step.item, step.ex) });
          void speak(plain(step.ex.en));
        }}
      >
        <label htmlFor="typed" className="sr-only">
          Tu respuesta
        </label>
        <input
          id="typed"
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          lang="en"
          disabled={!!feedback}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="h-14 rounded-2xl border-2 border-line bg-surface px-4 text-xl font-bold outline-none focus:border-accent"
          placeholder="Escribe la expresión…"
        />
        {!feedback && (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => onAnswer(false, 1, { correctText: step.answer, revealed: true, why: whyFor(step.item, step.ex) })}>
              No me acuerdo
            </button>
            <button type="submit" className="btn btn-primary" disabled={!value.trim()}>
              Comprobar
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function Speak({ step, feedback, onAnswer, onSkip }: { step: Extract<Step, { kind: "speak" }>; feedback: Feedback; onAnswer: (ok: boolean, grade: Grade, extra?: Partial<NonNullable<Feedback>>) => void; onSkip: () => void }) {
  const result = (r: SpeakResult) => {
    // La autoevaluación manda; el reconocimiento solo baja la nota si claramente no entendió.
    // Autoevaluación: lo que entienda el reconocedor es orientativo y nunca castiga tu memoria ni tu progreso.
    const grade: Grade = r.self === 3 ? 3 : r.self === 2 ? 2 : 1;
    onAnswer(grade > 1, grade, { kind: "self", note: r.ratio !== null ? `Esto entendió el reconocedor: ${Math.round(r.ratio * 100)} % de las palabras (orientativo).` : undefined });
  };
  return (
    <section className="flex flex-1 flex-col">
      <StepTitle>Dilo en voz alta</StepTitle>
      <p lang="en" className="mb-1 text-2xl font-bold">
        <Highlight text={step.ex.en} />
      </p>
      <p className="mb-5 text-muted">{step.ex.es}</p>
      {!feedback && <SpeakPanel target={step.ex.en} onResult={result} requireTerm={bracketed(step.ex.en)} />}
      {!feedback && (
        <button type="button" className="mt-auto pt-6 text-center font-bold text-muted underline sm:mt-6" onClick={onSkip}>
          Ahora no puedo hablar
        </button>
      )}
    </section>
  );
}

function FeedbackBar({ fb, gradable, onContinue }: { fb: NonNullable<Feedback>; gradable: boolean; onContinue: (g: Grade) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Enter" && !(e.target instanceof HTMLButtonElement) && onContinue(fb.grade);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [fb.grade, onContinue]);
  return (
    <div role="status" className="feedback-dock pb-safe">
      <div className="mx-auto max-w-2xl 2xl:max-w-3xl">
        <div className={`feedback-panel ${fb.ok ? "is-good" : "is-bad"}`}>
          <span className="feedback-ico" aria-hidden>
            {fb.ok ? <Check size={22} strokeWidth={3.2} /> : <X size={22} strokeWidth={3.2} />}
          </span>
          <div className="relative min-w-0 flex-1">
            {fb.ok && <FloatUp className="text-lg text-gold">+10 XP</FloatUp>}
            <p className={`text-lg font-black leading-tight ${fb.ok ? "text-good" : "text-bad"}`}>{fb.ok ? (fb.close ? "¡Casi perfecto!" : "¡Correcto!") : GENTLE[(fb.correctText?.length ?? 0) % GENTLE.length]}</p>
            {fb.correctText && (!fb.ok || fb.close || fb.note) && (
              <p className="mt-0.5 font-extrabold" lang="en">
                {fb.ok && <span className="mr-1 text-sm font-bold text-muted" lang="es">Lo correcto:</span>}
                {fb.correctText}
              </p>
            )}
            {fb.ops && (!fb.ok || fb.close) && <WordDiff ops={fb.ops} />}
            {fb.ops && !fb.ok && <OpsHint ops={fb.ops} />}
            {fb.note && <p className="mt-1 text-sm leading-relaxed text-muted">{fb.note}</p>}
            {fb.why && <WhyPanel why={fb.why} defaultOpen={!fb.ok} />}
          </div>
        </div>
        <div className="mt-3 flex gap-2 pb-2">
          {gradable && fb.ok && (
            <>
              <button type="button" className="btn btn-ghost h-12 px-3 text-sm" onClick={() => onContinue(2)} title="Me costó: repásalo antes">
                Me costó
              </button>
              <button type="button" className="btn btn-ghost h-12 px-3 text-sm" onClick={() => onContinue(4)} title="Muy fácil: espacia más">
                Fácil
              </button>
            </>
          )}
          <button ref={ref} type="button" className={`btn grow ${fb.ok ? "btn-primary" : "btn-bad"}`} onClick={() => onContinue(fb.grade)}>
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
}

function Finish({ xp, stats, streak, dayXp, goal, totalXp, name, bestCombo, errs, gems, meta, hearts, lost, unlimited = false, grace = false }: { grace?: boolean; unlimited?: boolean; hearts: number; lost: number; xp: number; stats: { right: number; total: number; learned: number }; streak: number; dayXp: number; goal: number; totalXp: number; name?: string; bestCombo: number; errs: Partial<Record<ErrorCategory, number>>; gems: number; meta: SessionMeta }) {
  const topErr = (Object.entries(errs) as [ErrorCategory, number][]).sort((a, b) => b[1] - a[1])[0];
  const celebrate = useCelebrations();
  const look = useLook();
  const acc = stats.total ? stats.right / stats.total : 1;
  // Lección perfecta: todas bien al primer intento (con al menos 4 ejercicios, para que signifique algo).
  const perfect = stats.total >= 4 && stats.right === stats.total;
  const before = levelFromXp(totalXp);
  const after = levelFromXp(totalXp + xp);
  const leveled = after.level > before.level;
  // Ilustración de celebración (tanda G): subir de nivel, racha nueva o meta del día cumplida en esta sesión.
  const justGoal = dayXp >= goal && dayXp - xp < goal;
  const scene = leveled ? "subiste-nivel" : justGoal ? (streak > 1 ? "racha-nueva" : "meta-cumplida") : null;
  const say = useMemo(() => doneSay(acc, name, stats.total + xp), [acc, name, stats.total, xp]);
  // Frase motivacional del día (la misma que en Hoy y en el diario).
  const quote = useMemo(() => quoteOfDay(new Date().toISOString().slice(0, 10)), []);
  const [shown, setShown] = useState(0);
  const [gemShown, setGemShown] = useState(0);
  useEffect(() => {
    playSfx(leveled || perfect ? "level" : "done");
    // Cuenta animada de XP; las gemas cuentan después, con su sonido, para que cada premio se note.
    const id = setInterval(() => setShown((n) => (n >= xp ? (clearInterval(id), xp) : Math.min(xp, n + Math.max(1, Math.ceil(xp / 25))))), 40);
    let gi: ReturnType<typeof setInterval> | undefined;
    const gt = gems > 0 ? setTimeout(() => {
      playSfx("gem");
      gi = setInterval(() => setGemShown((n) => (n >= gems ? (clearInterval(gi), gems) : n + 1)), Math.max(30, Math.min(90, 900 / gems)));
    }, 1100) : undefined;
    return () => (clearInterval(id), clearInterval(gi), clearTimeout(gt));
  }, [xp, leveled, perfect, gems]);
  const cards = [
    { label: "XP ganados", value: `+${shown}`, tone: "t-violet", icon: <IcoBolt size={28} /> },
    { label: "Precisión", value: `${Math.round(acc * 100)}%`, tone: "t-green", icon: <IcoTarget size={28} /> },
    { label: "Racha", value: `${streak}`, tone: "t-fire", icon: <IcoFlame size={28} className="flame" /> },
    { label: unlimited ? "Vidas ilimitadas" : grace ? "Primeros días: sin perder vidas" : lost === 0 ? "¡Sin perder vidas!" : `Vidas (−${lost})`, value: unlimited ? "∞" : `${hearts}`, tone: "t-pink", icon: <IcoHeart size={28} /> },
  ];
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-5 px-4 py-10 text-center">
      {celebrate && <Confetti count={leveled || perfect ? 110 : 70} />}
      <div className="relative grid place-items-center">
        {scene ? (
          <div className="finish-scene relative w-full max-w-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- ilustración de celebración */}
            <img src={`/ui/ligas/celebracion-${scene}.webp`} alt="" className="h-auto w-full" />
            <span className="absolute bottom-[6%] right-[4%] w-[40%]">
              <MyMascot size={150} mood="cheer" />
            </span>
          </div>
        ) : (
          <Celebration species={look.species} wear={wearOf(look)} />
        )}
        <Burst kind="mix" count={18} spread={120} size={18} />
      </div>
      <h1 className="text-4xl font-black">¡Sesión terminada!</h1>
      {perfect && (
        <p className="perfect-badge relative">
          <Burst kind="stars" count={14} spread={100} size={16} />
          <span aria-hidden>⭐</span> ¡Lección perfecta! {stats.total} de {stats.total} sin un solo error
        </p>
      )}
      <p className="rounded-2xl border-2 border-line bg-surface px-4 py-3 text-lg font-extrabold shadow-card">
        <span className="sr-only">{look.name} dice: </span>
        {say.text}
      </p>
      <figure className="max-w-sm text-center">
        <blockquote lang="en" className="font-display font-extrabold">
          “{quote.en}”
        </blockquote>
        <figcaption className="text-sm text-muted">{quote.es}</figcaption>
      </figure>
      {leveled && (
        <p className="animate-pop relative rounded-2xl bg-accent px-5 py-3 text-lg font-black text-white shadow-card">
          <Burst kind="stars" count={16} spread={110} size={18} />
          🏆 ¡Subiste al nivel {after.level}! {levelTitle(after.level)}
        </p>
      )}
      <p className="text-muted">
        {stats.learned > 0 ? `Aprendiste ${stats.learned} ${stats.learned === 1 ? "expresión nueva" : "expresiones nuevas"}. ` : ""}
        {bestCombo >= 3 ? `Tu mejor racha de aciertos: ${bestCombo}. ` : ""}
        Tus repasos ya quedaron programados.
      </p>
      <div className="stagger grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`stat-tile is-big ${c.tone}`}>
            <span className="stat-tile-label">{c.label}</span>
            <span className="stat-tile-value">
              {c.icon}
              {c.value}
            </span>
          </div>
        ))}
      </div>
      <div className="w-full">
        <p className="mb-2 text-sm font-bold text-muted">
          Meta de hoy: {Math.min(dayXp, goal)} / {goal} XP
        </p>
        <Bar value={dayXp} max={goal} color="var(--fire)" label="Meta diaria" />
      </div>
      <div className="w-full">
        <p className="mb-2 text-sm font-bold text-muted">
          Nivel {after.level} · {levelTitle(after.level)} · {after.into}/{after.span} XP
        </p>
        <Bar value={after.into} max={after.span} color="var(--accent)" label="Progreso de nivel" />
      </div>
      {!unlimited && hearts === 0 && (
        <p className="rounded-2xl bg-bad-soft px-4 py-3 text-sm font-bold text-bad">
          Te quedaste sin vidas, pero tu progreso cuenta igual. Recupéralas repasando (cada 8 aciertos en Repaso devuelven 1) y mañana recibes una extra.{" "}
          <Link href="/repaso" className="underline">
            Ir a Repaso
          </Link>
        </p>
      )}
      {gems > 0 && (
        <p className="gem-pill flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 font-black text-accent" aria-label={`+${gems} gemas`}>
          <span key={gemShown} className={gemShown ? "gem-got inline-flex" : "inline-flex"}>
            <Gem size={20} />
          </span>
          +{gemShown} gemas
        </p>
      )}
      {topErr && (
        <div className="module w-full p-4 text-left">
          <p className="font-black">Para la próxima: {ERROR_LABEL[topErr[0]].toLowerCase()}</p>
          <p className="text-sm text-muted">
            Hoy fue lo que más te costó ({topErr[1]} {topErr[1] === 1 ? "vez" : "veces"}). Lo verás de nuevo en tus repasos{topErr[0] === "preposition" || topErr[0] === "article" || topErr[0] === "word_order" || topErr[0] === "tense" ? "; también puedes hacer una micro-práctica en «Corrige la frase»." : "."}
          </p>
          {(topErr[0] === "preposition" || topErr[0] === "article" || topErr[0] === "word_order" || topErr[0] === "tense") && (
            <Link href="/practicar/corrige" className="btn btn-ghost mt-3 h-11 min-h-11">
              Micro-práctica de 2 minutos
            </Link>
          )}
        </div>
      )}
      {meta.kind === "mission" && meta.roleplayId && (
        <Link href={`/practicar/roleplay/${meta.roleplayId}`} className="btn btn-accent w-full">
          Misión final: la conversación
        </Link>
      )}
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Link href="/hoy" className="btn btn-primary grow">
          Volver al inicio
        </Link>
        <Link href="/sesion?min=5" className="btn btn-ghost grow">
          Otra ronda de 5 min
        </Link>
      </div>
      {stats.learned > 0 && (
        <Link href="/repaso?ver=nuevas" className="text-sm font-black text-brand-ink underline-offset-4 hover:underline">
          Repasar ahora lo que aprendiste ({stats.learned})
        </Link>
      )}
    </main>
  );
}

export { TYPE_LABEL };
