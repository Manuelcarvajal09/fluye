import { beforeEach, describe, expect, it, vi } from "vitest";

// Navegador mínimo: almacenamiento en memoria y un fetch que cada prueba controla.
const store = new Map<string, string>();
const fetchMock = vi.fn();
vi.stubGlobal("window", { addEventListener: () => {} });
vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
vi.stubGlobal("fetch", fetchMock);
vi.useFakeTimers();
const { postReview, flushReviews, pendingReviews } = await import("@/lib/review-queue");

const ok = (body: object) => new Response(JSON.stringify(body), { status: 200 });

describe("cola de repasos sin conexión", () => {
  beforeEach(() => {
    store.clear();
    fetchMock.mockReset();
  });
  it("sin red: reintenta una vez, guarda el repaso y avisa; al volver la red lo envía y vacía la cola", async () => {
    fetchMock.mockRejectedValue(new TypeError("sin red"));
    const queued = vi.fn();
    const p = postReview({ itemId: "voc-1", attemptId: "a1" }, queued);
    await vi.advanceTimersByTimeAsync(1600);
    expect(await p).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(queued).toHaveBeenCalledOnce();
    expect(pendingReviews()).toBe(1);

    fetchMock.mockReset().mockResolvedValue(ok({}));
    await flushReviews();
    expect(pendingReviews()).toBe(0);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ itemId: "voc-1", attemptId: "a1" });
  });
  it("un error del servidor (500) también se guarda; un 400 no, porque repetirlo no lo arregla", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 500 }));
    const p = postReview({ itemId: "voc-2" });
    await vi.advanceTimersByTimeAsync(1600);
    await p;
    expect(pendingReviews()).toBe(1);
    store.clear();
    fetchMock.mockReset().mockResolvedValue(new Response("", { status: 400 }));
    expect(await postReview({ itemId: "voc-3" })).toBeNull();
    expect(pendingReviews()).toBe(0);
  });
  it("con red devuelve la respuesta del servidor y no guarda nada", async () => {
    fetchMock.mockResolvedValue(ok({ gems: 2 }));
    expect(await postReview<{ gems: number }>({ itemId: "voc-4" })).toEqual({ gems: 2 });
    expect(pendingReviews()).toBe(0);
  });
});
