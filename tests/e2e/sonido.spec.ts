import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";
import { TEST_EMAIL } from "./helpers";

/** Los efectos de sonido (acierto y error) deben programar notas de verdad al responder. */
test.beforeAll(async () => {
  await clerkSetup();
});

test("responder suena: se programan notas al acertar o fallar", async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    const w = window as unknown as { __notes: number; __state: string[] };
    w.__notes = 0;
    w.__state = [];
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      constructor() {
        super();
        w.__state.push(this.state);
        const o = this.createOscillator.bind(this);
        this.createOscillator = () => (w.__notes++, o());
      }
    } as typeof AudioContext;
  });
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.goto("/sesion?min=5");
  const notes = () => page.evaluate(() => (window as unknown as { __notes: number }).__notes);
  for (let i = 0; i < 14; i++) {
    const cont = page.getByRole("button", { name: /^(Continuar|Siguiente|Empezar|¡Entendido!)$/ }).first();
    if (await cont.isVisible().catch(() => false)) {
      await cont.click();
      await page.waitForTimeout(400);
      continue;
    }
    const opt = page.locator("button.option:not([disabled])").first();
    const tile = page.locator("button.wb-tile:not(.is-used):not([disabled])").first();
    const check = page.getByRole("button", { name: "Comprobar" }).first();
    const before = await notes();
    if (await opt.isVisible().catch(() => false)) await opt.click();
    else if (await tile.isVisible().catch(() => false)) {
      await tile.click();
      await check.click();
    } else {
      await page.waitForTimeout(400);
      continue;
    }
    await page.waitForTimeout(700);
    const after = await notes();
    console.log(`respuesta ${i}: notas ${before} → ${after}`);
    expect(after).toBeGreaterThan(before);
    return;
  }
  throw new Error("no se encontró una pregunta de opciones");
});
