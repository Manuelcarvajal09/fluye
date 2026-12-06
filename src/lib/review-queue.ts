// Envío de repasos que aguanta redes malas (3G, metro, wifi que se cae): reintenta una vez y, si no hay forma,
// guarda el repaso en el dispositivo y lo reenvía al volver la conexión o al abrir la app. Cada repaso lleva su
// attemptId, así que el servidor nunca lo cuenta dos veces aunque llegue repetido.
const KEY = "fluye:repasos-pendientes";
const MAX = 300;

const read = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const write = (q: string[]) => {
  try {
    if (q.length) localStorage.setItem(KEY, JSON.stringify(q.slice(-MAX)));
    else localStorage.removeItem(KEY);
  } catch {
    /* almacenamiento lleno o bloqueado: se pierde solo lo que no cupo */
  }
};

const send = (body: string) => fetch("/api/review", { method: "POST", headers: { "content-type": "application/json" }, body, signal: AbortSignal.timeout(12_000) });
/** ¿Vale la pena reintentar? Solo fallos de red o del servidor; un 4xx (datos inválidos, sin sesión) no mejora repitiendo. */
const retriable = (r: Response) => r.status >= 500 || r.status === 429;

let flushing = false;
/** Reenvía lo pendiente, en orden. Se detiene en el primer fallo de red (seguimos sin conexión). */
export async function flushReviews() {
  if (flushing || typeof window === "undefined") return;
  flushing = true;
  try {
    let q = read();
    while (q.length) {
      const r = await send(q[0]).catch(() => null);
      if (!r || retriable(r)) break;
      // Relee antes de escribir: mientras tanto pudo entrar otro repaso a la cola.
      q = read().filter((b) => b !== q[0]);
      write(q);
    }
  } finally {
    flushing = false;
  }
}

/** Cuántos repasos esperan conexión (para avisar en pantalla). */
export const pendingReviews = () => (typeof window === "undefined" ? 0 : read().length);

/**
 * Envía un repaso. Devuelve la respuesta del servidor, o null si no se pudo: en ese caso (fallo de red o del servidor)
 * queda en la cola y se reenvía solo. `queued` avisa a quien llama para que pueda decírselo a la persona.
 */
export async function postReview<T = Record<string, unknown>>(payload: object, onQueued?: () => void): Promise<T | null> {
  const body = JSON.stringify(payload);
  let r = await send(body).catch(() => null);
  if (!r || retriable(r)) {
    await new Promise((ok) => setTimeout(ok, 1500));
    r = await send(body).catch(() => null);
  }
  if (!r || retriable(r)) {
    write([...read(), body]);
    onQueued?.();
    return null;
  }
  if (!r.ok) return null;
  void flushReviews();
  return (await r.json().catch(() => null)) as T | null;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flushReviews());
  // Al abrir la app: lo que quedó pendiente de la vez anterior.
  setTimeout(() => void flushReviews(), 4000);
}
