"use client";
import { useState } from "react";
import { Loader2, MessageCircleHeart, Wand2 } from "lucide-react";
import { MyMascot } from "../Coach";
import { AudioButton } from "../ui";

type Quota = { left: number; limit: number; unlimited: boolean };
type Help = { answer_en: string; notes_es: string; words: { en: string; es: string }[] };

const post = async (body: object) => {
  const r = await fetch("/api/journal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, j };
};

/**
 * Acompañante del diario: tu mascota te hace 1 o 2 preguntas sobre tu día (en inglés y español).
 * Respondes como puedas (inglés, español o mezcla); «Ayúdame a decirlo» lo convierte en inglés natural para que lo uses.
 */
export function JournalCoach({ day, answers, onAnswers, quota: q0, readOnly }: { day: string; answers: Record<string, string>; onAnswers: (a: Record<string, string>) => void; quota?: Quota; readOnly: boolean }) {
  const [quota, setQuota] = useState(q0);
  const [busy, setBusy] = useState<"ask" | 1 | 2 | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [help, setHelp] = useState<Partial<Record<1 | 2, Help>>>({});
  const qs = ([1, 2] as const).filter((n) => answers[`c${n}en`]);
  const noQuota = !!quota && !quota.unlimited && quota.left === 0;

  async function ask() {
    setMsg(null);
    setBusy("ask");
    const { ok, j } = await post({ action: "coach-ask", day }).catch(() => ({ ok: false, j: {} as Record<string, never> }));
    if (j.quota) setQuota(j.quota);
    if (ok && j.answers) onAnswers({ ...answers, ...j.answers });
    else setMsg(j.error ?? "No pudimos hablar con tu acompañante. Revisa tu conexión.");
    setBusy(null);
  }
  async function assist(n: 1 | 2) {
    setMsg(null);
    setBusy(n);
    const { ok, j } = await post({ action: "coach-help", day, n, draft: answers[`c${n}`] ?? "" }).catch(() => ({ ok: false, j: {} as Record<string, never> }));
    if (j.quota) setQuota(j.quota);
    if (ok && j.help) setHelp((h) => ({ ...h, [n]: j.help }));
    else setMsg(j.error ?? "No pudimos ayudarte ahora. Inténtalo en un momento.");
    setBusy(null);
  }

  return (
    <section className="module coach-card flex flex-col gap-4 p-5" aria-labelledby="acompanante">
      <div className="flex items-center gap-3">
        <span className="coach-pet shrink-0">
          <MyMascot size={64} animate="none" mood={busy ? "think" : qs.length ? "happy" : "encourage"} />
        </span>
        <div className="min-w-0">
          <h2 id="acompanante" className="text-lg font-black">
            Tu acompañante
          </h2>
          <p className="text-sm text-muted">Una o dos preguntas al día para conocerte y que aprendas a contarlo en inglés, con naturalidad.</p>
        </div>
      </div>

      {qs.length === 0 && !readOnly && (
        <button type="button" className="btn btn-primary self-start" onClick={() => void ask()} disabled={busy !== null || noQuota}>
          {busy === "ask" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <MessageCircleHeart size={18} aria-hidden />}
          {busy === "ask" ? "Pensando en tu día…" : "Hazme mis preguntas de hoy"}
        </button>
      )}
      {qs.length === 0 && readOnly && <p className="text-sm text-muted">Ese día no hubo preguntas.</p>}

      {qs.map((n, i) => {
        const h = help[n];
        return (
          <div key={n} className="coach-q flex flex-col gap-2" style={{ "--i": i } as React.CSSProperties}>
            <div className="coach-bubble flex items-start gap-2">
              <AudioButton pet text={answers[`c${n}en`]} size="sm" label="Escuchar la pregunta" />
              <p className="min-w-0">
                <b lang="en" className="block leading-snug">
                  {answers[`c${n}en`]}
                </b>
                <span className="block text-sm text-muted">{answers[`c${n}es`]}</span>
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="sr-only">Tu respuesta</span>
              <textarea
                value={answers[`c${n}`] ?? ""}
                disabled={readOnly}
                onChange={(x) => onAnswers({ ...answers, [`c${n}`]: x.target.value })}
                maxLength={400}
                rows={2}
                placeholder="Responde en inglés… o en español si te atoras"
                className="rounded-[var(--r-md)] border border-line bg-surface p-3 font-semibold outline-none focus:border-accent"
              />
            </label>
            {!readOnly && (
              <button type="button" className="btn btn-ghost h-10 min-h-10 self-start text-sm" onClick={() => void assist(n)} disabled={busy !== null || noQuota}>
                {busy === n ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Wand2 size={16} aria-hidden />}
                {busy === n ? "Buscando las palabras…" : (answers[`c${n}`] ?? "").trim() ? "Ayúdame a decirlo en inglés" : "No sé qué decir, ayúdame"}
              </button>
            )}
            {h && (
              <div className="coach-help flex flex-col gap-2 rounded-[var(--r-md)] bg-brand-soft/60 p-3">
                <div className="flex items-start gap-2">
                  <AudioButton text={h.answer_en.replace(/[[\]]/g, "")} size="sm" label="Escuchar la respuesta en inglés" />
                  <p lang="en" className="min-w-0 font-bold leading-snug">
                    {h.answer_en}
                  </p>
                </div>
                {h.notes_es && <p className="text-sm">{h.notes_es}</p>}
                {h.words.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {h.words.map((w) => (
                      <li key={w.en} className="chip bg-surface text-xs">
                        <b lang="en">{w.en}</b>&nbsp;· {w.es}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="btn btn-primary h-10 min-h-10 self-start text-sm"
                  onClick={() => {
                    onAnswers({ ...answers, [`c${n}`]: h.answer_en });
                    setHelp((x) => ({ ...x, [n]: undefined }));
                  }}
                >
                  Usar esta respuesta
                </button>
              </div>
            )}
          </div>
        );
      })}

      {msg && (
        <p role="alert" className="text-sm font-bold text-bad">
          {msg}
        </p>
      )}
      {!readOnly && quota && <p className="text-xs text-muted">Usa IA{quota.unlimited ? " · sin límite para ti" : ` · te quedan ${quota.left} de ${quota.limit} usos hoy`}.</p>}
    </section>
  );
}
