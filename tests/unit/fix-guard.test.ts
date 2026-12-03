import { describe, expect, it } from "vitest";
import { isRealFix } from "@/lib/fix-guard";

const f = (wrong: string, right: string) => ({ wrong, right, why_es: "x" });

describe("isRealFix", () => {
  it("descarta una corrección idéntica a lo que ya estaba bien (caso de la charla)", () => {
    expect(isRealFix(f("I love snow sports", "I love snow sports"), "I like winter i love snow sports", "casual")).toBe(false);
  });
  it("en la charla no cuenta mayúsculas ni puntuación", () => {
    expect(isRealFix(f("i love snow sports", "I love snow sports."), "I like winter i love snow sports", "casual")).toBe(false);
  });
  it("acepta un error real que sí está en el mensaje", () => {
    expect(isRealFix(f("we was", "we were"), "Yesterday we was very happy", "casual")).toBe(true);
  });
  it("descarta un fragmento que la persona no escribió", () => {
    expect(isRealFix(f("I goed", "I went"), "Yesterday I go to the park", "casual")).toBe(false);
  });
  it("en el diario la «i» minúscula sí es corrección, pero no un punto final", () => {
    expect(isRealFix(f("i love", "I love"), "i love snow", "strict")).toBe(true);
    expect(isRealFix(f("I love snow", "I love snow."), "I love snow", "strict")).toBe(false);
  });
  it("acepta español convertido a inglés", () => {
    expect(isRealFix(f("me gusta", "I like"), "me gusta winter", "casual")).toBe(true);
  });
});
