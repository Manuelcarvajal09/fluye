import { describe, expect, it } from "vitest";
import { gradeAnswer, gradeBest } from "@/lib/answer";
import { contains, evaluateFix } from "@/lib/evaluate";

const r = (input: string, target: string) => gradeAnswer(input, target).result;

describe("margen de error: lo que NO debe contar como fallo", () => {
  it("apóstrofos de cualquier teclado, mayúsculas, acentos y puntuación", () => {
    for (const x of ["I don´t know", "i don’t know", "I don`t know.", "I DONʼT KNOW!!", "i dont know"]) expect(r(x, "I don't know"), x).not.toBe("wrong");
    expect(r("I don´t know", "I don't know")).toBe("exact");
  });
  it("dos letras cambiadas de lugar son un desliz, no otra palabra", () => {
    for (const [x, t] of [["teh book", "the book"], ["my freind", "my friend"], ["waht time is it", "what time is it"]]) expect(r(x, t), x).toBe("close");
  });
  it("'s puede ser is o has; 'd, would o had; y las contracciones con 've", () => {
    expect(r("He has been working all day", "He's been working all day")).toBe("exact");
    expect(r("He is tired", "He's tired")).toBe("exact");
    expect(r("I had already left", "I'd already left")).toBe("exact");
    expect(r("You should have called", "You should've called")).toBe("exact");
    expect(r("hes busy", "He's busy")).toBe("exact");
  });
  it("ortografía británica o canadiense, okay/ok, cifras y palabras compuestas", () => {
    expect(r("My favourite colour", "My favorite color")).toBe("exact");
    expect(r("the centre of town", "the center of town")).toBe("exact");
    expect(r("I realised it", "I realized it")).toBe("exact");
    expect(r("It's ok", "It's okay")).toBe("exact");
    expect(r("I'm thirty", "I'm 30")).toBe("exact");
    expect(r("twenty five dollars", "25 dollars")).toBe("exact");
    expect(r("a followup email", "a follow-up email")).toBe("exact");
    expect(r("rock & roll", "rock and roll")).toBe("exact");
  });
  it("un artículo de más o de menos en frases cortas cuenta, con la corrección a la vista", () => {
    expect(r("thing is", "the thing is")).toBe("close");
    expect(r("a apple", "an apple")).toBe("close");
  });
  it("varias respuestas válidas: vale cualquiera", () => {
    expect(gradeBest("have a good one", ["have a good day", "have a good one"]).result).toBe("exact");
  });
});

describe("margen de error: lo que SÍ es un fallo", () => {
  it("negaciones, otra palabra con contenido y respuestas vacías", () => {
    expect(r("I know", "I don't know")).toBe("wrong");
    expect(r("She has a car", "She is a car")).toBe("wrong");
    expect(r("I like cats", "I like dogs")).toBe("wrong");
    expect(r("", "hello")).toBe("wrong");
    expect(r("the one", "the 1")).toBe("wrong");
  });
});

describe("conversaciones y «Corrige la frase» usan el mismo margen", () => {
  it("contains acepta contracciones y su forma completa", () => {
    expect(contains("Yes, he has been here", "he's been")).toBe(true);
    expect(contains("He is from Mexico", "he's from")).toBe(true);
  });
  it("evaluateFix: otra forma válida de la corrección cuenta", () => {
    const e = { id: "x", wrong: "I have 30 years", right: ["I'm 30 years old."], pattern: "\\bhave \\d+ years\\b", why_es: "" } as never;
    expect(evaluateFix("I am thirty years old", e)).toBe("right");
    expect(evaluateFix("I have 30 years", e)).toBe("wrong");
  });
});
