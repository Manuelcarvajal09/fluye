import { describe, expect, it } from "vitest";
import { BATCH, WORD_GIFTS, batchCount, batchSlice, giftStates, levelOfBand, nextGift } from "@/lib/words-rules";

describe("vocabulario esencial", () => {
  it("asigna los niveles A1–C2 por banda de frecuencia", () => {
    expect(levelOfBand("1k")).toBe("A1");
    expect(levelOfBand("2k")).toBe("A2");
    expect(levelOfBand("3k")).toBe("B1");
    expect(levelOfBand("5k")).toBe("B2");
    expect(levelOfBand("8k")).toBe("C1");
    expect(levelOfBand("10k+")).toBe("C2");
  });
  it("parte en lotes de 25", () => {
    const list = Array.from({ length: 1126 }, (_, i) => i);
    expect(batchCount(list.length)).toBe(46);
    expect(batchSlice(list, 1)).toHaveLength(BATCH);
    expect(batchSlice(list, 46)).toHaveLength(1126 - 45 * BATCH);
  });
  it("los regalos van de menos a más y se cobran una sola vez", () => {
    for (let i = 1; i < WORD_GIFTS.length; i++) {
      expect(WORD_GIFTS[i].n).toBeGreaterThan(WORD_GIFTS[i - 1].n);
      expect(WORD_GIFTS[i].gems).toBeGreaterThan(WORD_GIFTS[i - 1].gems);
    }
    const s = giftStates(320, new Set([50, 100]));
    expect(s.find((g) => g.n === 100)!.state).toBe("claimed");
    expect(s.find((g) => g.n === 300)!.state).toBe("ready");
    expect(s.find((g) => g.n === 500)).toMatchObject({ state: "locked", left: 180 });
    expect(nextGift(320)!.n).toBe(500);
    expect(nextGift(9999)).toBeUndefined();
  });
});
