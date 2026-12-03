"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Send } from "lucide-react";
import type { Mood } from "@/lib/wardrobe";
import { MyMascot, useLook } from "../Coach";
import { AudioButton } from "../ui";
import { PET_VOICES } from "@/lib/pet-voice";
import { petVoicePref, setPetVoicePref, speakPet } from "@/lib/audio/tts";

type Quota = { left: number; limit: number; unlimited: boolean };
type Fix = { wrong: string; right: string; why_es: string };
type Msg = { role: "user"; text: string } | { role: "pet"; text: string; es: string; mood: Mood; fix: Fix | null };
type Saved = { topic: string; msgs: Msg[]; suggestions: string[] };

const KEY = "fluye:charla";
const MAX_LEN = 300;

/**
 * Charla con tu mascota. La mascota cambia de cara según lo que dices, te responde a tu nivel con su audio y su
 * traducción, y corrige como mucho un error por mensaje. La conversación vive en este navegador (se borra al cerrar).
 */
export function PetChat({ topics, quota: q0 }: { topics: { id: string; label: string }[]; quota: Quota }) {
  const look = useLook();
  const [topic, setTopic] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState(q0);
  const [voice, setVoice] = useState<string | null>(null);
  // La voz elegida vive en este dispositivo; se lee tras pintar (en el servidor no hay localStorage).
  useEffect(() => {
    const id = requestAnimationFrame(() => setVoice(petVoicePref()));
    return () => cancelAnimationFrame(id);
  }, []);
  const endRef = useRef<HTMLDivElement>(null);
  const noQuota = !quota.unlimited && quota.left === 0;
  const lastPet = [...msgs].reverse().find((m) => m.role === "pet") as Extract<Msg, { role: "pet" }> | undefined;
  const mood: Mood = busy ? "think" : (lastPet?.mood ?? "happy");

  // Recupera la charla de esta pestaña (si recargas no la pierdes).
  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
      if (s?.topic && Array.isArray(s.msgs)) {
        // sessionStorage solo existe en el navegador: se lee tras montar para no romper la hidratación.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTopic(s.topic);
        setMsgs(s.msgs);
        setSuggestions(s.suggestions ?? []);
      }
    } catch {}
  }, []);
  useEffect(() => {
    try {
      if (topic) sessionStorage.setItem(KEY, JSON.stringify({ topic, msgs, suggestions } satisfies Saved));
      else sessionStorage.removeItem(KEY);
    } catch {}
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [topic, msgs, suggestions]);

  async function ask(t: string, history: Msg[]) {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: t, history: history.map((m) => ({ role: m.role, text: m.text })) }),
      });
      const j = await r.json().catch(() => ({}));
      if (j.quota) setQuota(j.quota);
      if (!r.ok || !j.reply) throw new Error(j.error ?? `${look.name} no pudo responder. Inténtalo en un momento.`);
      const p = j.reply as { reply: string; reply_es: string; mood: Mood; fix: Fix | null; suggestions: string[] };
      setMsgs([...history, { role: "pet", text: p.reply, es: p.reply_es, mood: p.mood, fix: p.fix }]);
      setSuggestions(p.suggestions);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo falló.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function start(t: string) {
    setTopic(t);
    setMsgs([]);
    setSuggestions([]);
    void ask(t, []);
  }

  async function send(raw: string) {
    const t = raw.trim().slice(0, MAX_LEN);
    if (!t || busy || !topic || noQuota) return;
    const history: Msg[] = [...msgs, { role: "user", text: t }];
    setMsgs(history);
    setSuggestions([]);
    setText("");
    // Si falla, tu mensaje se queda escrito para reenviarlo.
    if (!(await ask(topic, history))) {
      setMsgs(msgs);
      setText(t);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="module flex flex-col items-center gap-2 p-4 text-center">
        <MyMascot key={mood} mood={mood} size={150} animate={busy ? "bob" : "hop"} />
        <p className="font-black">{busy ? `${look.name} está pensando…` : topic ? `Platicando con ${look.name}` : `Practica tu inglés con ${look.name}`}</p>
        {!topic && <p className="max-w-prose text-sm text-muted">Escríbele en inglés como puedas. Te responde a tu nivel, con su propia voz y traducción, y te corrige un error a la vez.</p>}
        {voice && (
          <label className="flex items-center gap-2 text-sm font-bold">
            Voz de {look.name}:
            <select
              value={voice}
              onChange={(e) => {
                setVoice(e.target.value);
                setPetVoicePref(e.target.value);
                void speakPet(`Hi! I'm ${look.name}. Do you like my voice?`, { voice: e.target.value });
              }}
              className="h-10 rounded-[var(--r-md)] border border-line bg-surface px-2 font-bold"
            >
              {PET_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} · {v.desc}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {!topic ? (
        <section aria-labelledby="temas" className="flex flex-col gap-2">
          <h2 id="temas" className="font-black">
            ¿De qué quieres platicar?
          </h2>
          <div className="flex flex-wrap gap-2">
            {topics.map((t) => (
              <button key={t.id} type="button" className="chip-btn" disabled={noQuota} onClick={() => start(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <ol className="flex flex-col gap-3" aria-live="polite" aria-label="Conversación">
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <li key={i} lang="en" className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-brand px-4 py-2.5 font-semibold text-white">
                  {m.text}
                </li>
              ) : (
                <li key={i} className="flex max-w-[92%] flex-col gap-2 self-start">
                  {m.fix && (
                    <div className="rounded-[var(--r-sm)] border border-line bg-surface-2 p-3 text-sm">
                      <span className="block text-xs font-bold text-muted">Corrección</span>
                      <span lang="en">
                        <s className="text-bad">{m.fix.wrong}</s> → <b className="text-good">{m.fix.right}</b>
                      </span>
                      <span className="mt-0.5 block text-muted">{m.fix.why_es}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2">
                    <MyMascot mood={m.mood} size={40} animate="none" className="mt-1" />
                    <div className="rounded-2xl rounded-tl-md border-2 border-line bg-surface px-4 py-2.5">
                      <div className="flex items-start gap-2">
                        <p lang="en" className="font-semibold">
                          {m.text}
                        </p>
                        <AudioButton pet text={m.text} size="sm" label={`Escuchar a ${look.name}`} autoPlayKey={i === msgs.length - 1 ? `charla-${i}` : undefined} />
                      </div>
                      <details className="mt-1 text-sm text-muted">
                        <summary className="cursor-pointer font-bold">En español</summary>
                        {m.es}
                      </details>
                    </div>
                  </div>
                </li>
              ),
            )}
            {busy && (
              <li className="self-start text-sm font-bold text-muted">
                <Loader2 size={16} className="mr-1 inline animate-spin" aria-hidden />
                {look.name} está escribiendo…
              </li>
            )}
          </ol>

          {error && (
            <p role="alert" className="text-sm font-bold text-bad">
              {error}
            </p>
          )}

          {!!suggestions.length && !busy && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-muted">Puedes responder, por ejemplo:</span>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s} type="button" lang="en" className="chip-btn text-left" onClick={() => setText(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
          >
            <label htmlFor="charla-msg" className="sr-only">
              Tu mensaje en inglés
            </label>
            <textarea
              id="charla-msg"
              lang="en"
              rows={2}
              maxLength={MAX_LEN}
              value={text}
              disabled={noQuota}
              placeholder={noQuota ? "Se acabaron tus mensajes de hoy" : "Write in English…"}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(text);
                }
              }}
              className="min-h-12 flex-1 resize-none rounded-2xl border-2 border-line bg-surface px-4 py-2.5 font-semibold outline-none focus:border-accent"
            />
            <button type="submit" className="btn btn-primary h-12 w-12 shrink-0 !p-0" disabled={busy || !text.trim() || noQuota} aria-label="Enviar">
              {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Send size={20} aria-hidden />}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>Usa IA · {quota.unlimited ? "sin límite para ti" : `te quedan ${quota.left} de ${quota.limit} mensajes hoy`}</span>
            <button type="button" className="btn btn-ghost h-9 px-3 text-sm" onClick={() => {
                setTopic(null);
                setMsgs([]);
                setSuggestions([]);
                setError(null);
              }}
            >
              <RotateCcw size={16} aria-hidden /> Cambiar de tema
            </button>
          </div>
        </>
      )}
    </div>
  );
}
