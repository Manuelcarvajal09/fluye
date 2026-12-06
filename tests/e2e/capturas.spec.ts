import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { test } from "@playwright/test";
import { TEST_EMAIL } from "./helpers";

/**
 * Capturas para revisar a ojo (no comprueba nada; una E2E en verde no demuestra calidad visual).
 * SHOTS="hoy,explorar" VP=iphone|pc TEMA=light|dark DIR=antes npx playwright test --project=capturas
 */
// Sin barra inicial (Git Bash convierte «/hoy» en una ruta de Windows): SHOTS="hoy,explorar,repaso?ver=todo".
const PAGES = (process.env.SHOTS ?? "hoy,explorar,mapa,repaso,perfil").split(",").map((p) => "/" + p.replace(/^\//, ""));
const VP = { iphone: { width: 390, height: 844 }, ipad: { width: 820, height: 1180 }, pc: { width: 1440, height: 900 } }[process.env.VP ?? "iphone"] ?? { width: 390, height: 844 };
const DIR = process.env.DIR ?? "ahora";

test.beforeAll(async () => {
  await clerkSetup();
});

test("capturas", async ({ page }) => {
  test.setTimeout(600_000);
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.setViewportSize(VP);
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState("load");
    if (process.env.TEMA) await page.evaluate((t) => (document.documentElement.dataset.theme = t), process.env.TEMA);
    await page.waitForTimeout(1200);
    // MEDIR="expresión JS" imprime su valor (para medir anchos, posiciones, etc.).
    if (process.env.MEDIR) console.log(path, JSON.stringify(await page.evaluate(process.env.MEDIR)));
    // CLICK="Vidas" toca el botón con ese nombre antes de la captura (para ver ventanitas abiertas).
    // ABRIR="Probar los recorridos" toca un texto antes (p. ej. un <summary>).
    if (process.env.ABRIR) await page.getByText(new RegExp(process.env.ABRIR)).first().click();
    if (process.env.CLICK) {
      await page.getByRole("button", { name: new RegExp(process.env.CLICK) }).first().click();
      // FOTOS="300,900,1600" toma capturas a esos milisegundos tras el toque (para revisar animaciones).
      if (process.env.FOTOS) {
        let t0 = 0;
        for (const ms of process.env.FOTOS.split(",").map(Number)) {
          await page.waitForTimeout(ms - t0);
          t0 = ms;
          await page.screenshot({ path: `.capturas/${DIR}/${path.replace(/[/?=&]/g, "_")}-${ms}.png` });
        }
        continue;
      }
      // ESPERA=15000 para dar tiempo a lo que tarda (p. ej. una respuesta de la IA).
      await page.waitForTimeout(Number(process.env.ESPERA ?? 500));
    }
    // FOCO=".map-bubble" centra ese elemento en pantalla antes de la captura (úsalo con FULL=0).
    if (process.env.FOCO) {
      await page.locator(process.env.FOCO).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(400);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) console.log(`DESBORDE ${path}: ${overflow}px`);
    await page.screenshot({ path: `.capturas/${DIR}/${process.env.VP ?? "iphone"}${path.replace(/[/?=&]/g, "_")}.png`, fullPage: process.env.FULL !== "0" });
  }
});
