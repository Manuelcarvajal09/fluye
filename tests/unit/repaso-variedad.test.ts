import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: () => ({}), schema: {} }));

import { pickDue } from "@/lib/session";
import { ITEMS } from "@/lib/content";

// Antes: si vencían muchas tarjetas de voz, el repaso era solo «dilo en voz alta».
describe("variedad del repaso", () => {
  const ids = ITEMS.slice(0, 30).map((i) => i.id);
  it("como mucho una cuarta parte es de voz y el resto se llena con otras modalidades", () => {
    const due = [...ids.slice(0, 20).map((itemId) => ({ itemId, mode: "speak" })), ...ids.slice(10, 30).map((itemId) => ({ itemId, mode: "prod" }))];
    const got = pickDue(due, 12);
    expect(got).toHaveLength(12);
    expect(got.filter((c) => c.mode === "speak")).toHaveLength(3);
    // Una sola modalidad por expresión.
    expect(new Set(got.map((c) => c.itemId)).size).toBe(12);
  });
  it("si solo hay tarjetas de voz, entran pocas (no una sesión entera de grabarse)", () => {
    const got = pickDue(ids.map((itemId) => ({ itemId, mode: "speak" })), 12);
    expect(got.length).toBe(3);
  });
});
