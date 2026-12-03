import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// iPhone (iOS 17+): con la sesión de audio en «playback», iOS rechaza el micrófono como si no hubiera permiso.
describe("sesión de audio y micrófono", () => {
  const session = { type: "auto" };
  beforeAll(() => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("navigator", { audioSession: session });
    vi.stubGlobal("AudioContext", class { state = "running"; currentTime = 0; destination = {}; createOscillator() { throw new Error("sin audio en pruebas"); } resume() { return Promise.resolve(); } });
  });
  afterAll(() => vi.unstubAllGlobals());

  it("al grabar pasa a play-and-record y los efectos no lo regresan a playback hasta terminar", async () => {
    const { micSession, playSfx } = await import("@/lib/audio/sfx");
    playSfx("tap");
    expect(session.type).toBe("playback");
    micSession(true);
    expect(session.type).toBe("play-and-record");
    playSfx("tap");
    expect(session.type).toBe("play-and-record");
    micSession(false);
    expect(session.type).toBe("playback");
  });
});
