"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { playSfx } from "@/lib/audio/sfx";

type Card = { front: string; back: string; example: string; exampleEs: string; note: string };
const EMPTY: Card = { front: "", back: "", example: "", exampleEs: "", note: "" };

async function post(body: object) {
  const r = await fetch("/api/cards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (!r) return "Sin conexión. Inténtalo de nuevo.";
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  return r.ok ? null : j.error ?? "No se pudo guardar";
}

/** Formulario de tarjeta propia: frente en inglés, reverso en español, ejemplo opcional. */
function CardForm({ initial, onSave, onCancel, submit }: { initial: Card; onSave: (c: Card) => Promise<string | null>; onCancel?: () => void; submit: string }) {
  const [c, setC] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof Card) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const error = await onSave(c);
        setBusy(false);
        setErr(error);
        if (!error) setC(initial);
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-bold">
          En inglés
          <input className="input" lang="en" required maxLength={120} value={c.front} onChange={set("front")} placeholder="then again" autoCapitalize="none" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          En español
          <input className="input" required maxLength={200} value={c.back} onChange={set("back")} placeholder="aunque, por otro lado" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          <span>
            Ejemplo <span className="font-normal text-muted">(opcional)</span>
          </span>
          <input className="input" lang="en" maxLength={300} value={c.example} onChange={set("example")} placeholder="It's pricey. Then again, it lasts for years." />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          <span>
            Traducción del ejemplo <span className="font-normal text-muted">(opcional)</span>
          </span>
          <input className="input" maxLength={300} value={c.exampleEs} onChange={set("exampleEs")} placeholder="Es cara. Aunque, por otro lado, dura años." />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm font-bold">
        <span>
          Nota <span className="font-normal text-muted">(opcional: dónde la oíste, cuándo se usa…)</span>
        </span>
        <input className="input" maxLength={300} value={c.note} onChange={set("note")} />
      </label>
      {err && (
        <p role="alert" className="text-sm font-bold text-bad">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn btn-primary">
          {submit}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

export function NewCardForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <details className="module" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="flex cursor-pointer items-center gap-2 p-4 font-black">
        <Plus size={20} aria-hidden /> Nueva tarjeta
        {saved && (
          <span className="text-sm font-bold text-good" role="status">
            · «{saved}» ya está en tus repasos
          </span>
        )}
      </summary>
      <div className="px-4 pb-4">
        <CardForm
          initial={EMPTY}
          submit="Guardar tarjeta"
          onSave={async (c) => {
            const err = await post({ action: "create", ...c });
            if (!err) {
              playSfx("ok");
              setSaved(c.front);
              router.refresh();
            }
            return err;
          }}
        />
      </div>
    </details>
  );
}

/** Acciones de una fila del buscador: pausar o reanudar; en tus tarjetas, además editar y borrar. */
export function CardActions({ id, paused, card }: { id: string; paused: boolean; card?: Card }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState("");
  async function act(body: object) {
    setBusy(true);
    setErr((await post(body)) ?? "");
    setBusy(false);
    router.refresh();
  }
  // La confirmación de borrar se retira sola. (Con onBlur, Safari quitaba el botón antes de recibir el toque.)
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), 4000);
    return () => clearTimeout(t);
  }, [confirm]);
  if (editing && card)
    return (
      <div className="w-full basis-full pt-2">
        <CardForm
          initial={card}
          submit="Guardar cambios"
          onCancel={() => setEditing(false)}
          onSave={async (c) => {
            const err = await post({ action: "update", id, ...c });
            if (!err) (setEditing(false), router.refresh());
            return err;
          }}
        />
      </div>
    );
  return (
    <span className="flex shrink-0 items-center gap-1">
      {card && (
        <button type="button" className="icon-btn" aria-label={`Editar «${card.front}»`} title="Editar" onClick={() => setEditing(true)}>
          <Pencil size={18} aria-hidden />
        </button>
      )}
      <button type="button" disabled={busy} className="icon-btn" aria-label={paused ? "Reanudar repasos" : "Pausar (no mostrar en repasos)"} title={paused ? "Reanudar" : "Pausar"} onClick={() => act({ action: paused ? "resume" : "suspend", items: [id] })}>
        {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
      </button>
      {card &&
        (confirm ? (
          <button type="button" disabled={busy} className="btn btn-ghost h-10 min-h-10 !px-3 text-bad" onClick={() => act({ action: "delete", id })} autoFocus>
            ¿Borrar?
          </button>
        ) : (
          <button type="button" className="icon-btn" aria-label={`Borrar «${card.front}»`} title="Borrar" onClick={() => setConfirm(true)}>
            <Trash2 size={18} aria-hidden />
          </button>
        ))}
      {err && (
        <span role="alert" className="text-xs font-bold text-bad">
          {err}
        </span>
      )}
    </span>
  );
}
