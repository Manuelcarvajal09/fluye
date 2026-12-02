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

test("el «tic» solo suena en botones y enlaces; la barra se esconde al escribir y vuelve a su sitio", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    (window as unknown as { __tapLog: number[] }).__tapLog = [];
  });
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.goto("/amigos?tab=amigos");
  const taps = () => page.evaluate(() => (window as unknown as { __tapLog: number[] }).__tapLog.length);
  await expect(page.getByRole("tab", { name: /Amigos/ })).toHaveAttribute("aria-selected", "true");
  // Tocar texto o el fondo: nada.
  await page.getByText("Compártelo con quien quieras", { exact: false }).click();
  await page.mouse.click(4, 400);
  expect(await taps()).toBe(0);
  // Una pestaña sí suena (y cambia la dirección sin recargar).
  await page.getByRole("tab", { name: /Buzón/ }).click();
  expect(await taps()).toBe(1);
  await expect(page).toHaveURL(/tab=buzon/);
  await page.getByRole("tab", { name: /Amigos/ }).click();

  // Al escribir, la barra de abajo se esconde; al salir del campo vuelve pegada al borde.
  const bar = page.locator("nav.tabbar");
  await page.locator("#friend-code").focus();
  await expect(page.locator("html")).toHaveAttribute("data-kb", "1");
  await page.locator("#friend-code").blur();
  await expect(page.locator("html")).not.toHaveAttribute("data-kb", "1");
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(400);
  const box = await bar.boundingBox();
  expect(box).not.toBeNull();
  // Flota a medio rem del borde (sin teclado).
  expect(Math.round(box!.y + box!.height)).toBeGreaterThanOrEqual(832);
  expect(Math.round(box!.y + box!.height)).toBeLessThanOrEqual(840);
  // Y es baja: unos 60 px (antes ~75).
  expect(box!.height).toBeLessThan(66);
});

test("cerrar el perfil vuelve a donde lo abriste, aunque pases por Ajustes", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.goto("/explorar");
  await page.locator("a.statbar-pet").click();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.getByRole("link", { name: "Ajustes", exact: true }).click();
  await expect(page).toHaveURL(/\/ajustes$/);
  await page.locator("a.back-link", { hasText: "Perfil" }).click();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.getByRole("button", { name: "Cerrar perfil" }).click();
  await expect(page).toHaveURL(/\/explorar$/);
});

test("las gemas llevan a la tienda (cofres, vidas) y «Volver» regresa; el armario solo viste", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.goto("/explorar");
  await page.locator("a.stat-gem").click();
  await expect(page).toHaveURL(/\/tienda$/);
  await expect(page.getByRole("heading", { name: "Tienda" })).toBeVisible();
  const shopTabs = page.getByRole("tablist", { name: "Secciones de la tienda" }).getByRole("tab");
  await expect(shopTabs).toHaveText(["Cofres", "Vidas y extras", "Movimientos"]);
  await page.locator("a.back-link", { hasText: "Volver" }).click();
  await expect(page).toHaveURL(/\/explorar$/);
  // El armario: ropa, mascotas y estilo, sin cofres ni vidas.
  await page.goto("/armario");
  await expect(page.getByRole("tablist", { name: "Secciones del armario" }).getByRole("tab")).toHaveText(["Ropa", "Mascotas", "Estilo"]);
  // Enlaces viejos al armario siguen funcionando.
  await page.goto("/tienda?tab=mascotas");
  await expect(page).toHaveURL(/\/armario\?tab=mascotas$/);
});
