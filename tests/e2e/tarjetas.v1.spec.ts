import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ensureTestUser, sql, TEST_EMAIL } from "./helpers";

/** Buscador del Repaso con tarjetas propias, y la sección de conectores con sus ejercicios. */
let uid = "";
test.beforeAll(async () => {
  await clerkSetup();
  uid = await ensureTestUser();
  await sql().query("insert into profiles (user_id, name, onboarded_at, level) values ($1, 'Prueba', now(), 'B1') on conflict (user_id) do update set onboarded_at = coalesce(profiles.onboarded_at, now())", [uid]);
  await sql().query("delete from cards where user_id = $1 and item_id like 'my-%'", [uid]);
  await sql().query("delete from user_cards where user_id = $1", [uid]);
});
async function login(page: Page) {
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
}

test("tarjeta propia: se crea, se encuentra, se repasa, se pausa y se borra", async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  await page.goto("/repaso/buscar");
  await expect(page.getByRole("heading", { name: "Buscar tarjetas" })).toBeVisible();
  await page.getByText("Nueva tarjeta").click();
  await page.getByLabel("En inglés").fill("zany pickle");
  await page.getByLabel("En español").fill("pepinillo loco");
  await page.getByLabel(/^Ejemplo/).fill("That was a zany pickle, honestly.");
  await page.getByRole("button", { name: "Guardar tarjeta" }).click();
  await expect(page.getByRole("status").filter({ hasText: "zany pickle" })).toBeVisible();
  expect((await sql().query("select count(*)::int n from cards where user_id = $1 and item_id like 'my-%'", [uid]))[0].n).toBe(4);

  // Se encuentra por español y sin acentos.
  await page.getByRole("searchbox").fill("PEPINILLO");
  await page.getByRole("button", { name: "Buscar" }).click();
  const row = page.locator(".row-list li").filter({ hasText: "zany pickle" });
  await expect(row).toBeVisible();
  await expect(row.getByText("Mi tarjeta")).toBeVisible();

  // «Repasar estas» abre el Repaso solo con esa tarjeta; calificarla la guarda en FSRS.
  await page.getByRole("link", { name: "Repasar estas" }).click();
  await expect(page).toHaveURL(/q=PEPINILLO/);
  await expect(page.getByText("zany pickle").first()).toBeVisible();
  const before = (await sql().query("select count(*)::int n from review_logs where user_id = $1 and item_id like 'my-%'", [uid]))[0].n;
  const r = await page.request.post("/api/review", { data: { itemId: (await sql().query("select id from user_cards where user_id = $1", [uid]))[0].id, mode: "recog", grade: 3, correct: true } });
  expect(r.ok()).toBe(true);
  expect((await sql().query("select count(*)::int n from review_logs where user_id = $1 and item_id like 'my-%'", [uid]))[0].n).toBe(before + 1);

  // Pausar y borrar desde el buscador.
  await page.goto("/repaso/buscar?q=zany");
  await page.getByRole("button", { name: "Pausar (no mostrar en repasos)" }).click();
  await expect(page.getByText(/En pausa ·/)).toBeVisible();
  await page.getByRole("button", { name: "Borrar «zany pickle»" }).click();
  await page.getByRole("button", { name: "¿Borrar?" }).click();
  await expect(page.getByText(/Nada con «zany»/)).toBeVisible();
  expect((await sql().query("select count(*)::int n from cards where user_id = $1 and item_id like 'my-%'", [uid]))[0].n).toBe(0);

  // Nadie toca tarjetas ajenas: borrar un id que no es tuyo no hace nada.
  const x = await page.request.post("/api/cards", { data: { action: "delete", id: "my-ajena123" } });
  expect(x.status()).toBe(404);
});

test("conectores: lista por función y una ronda de 10 ejercicios que cuenta en el repaso", async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  await page.goto("/practicar/conectores");
  await expect(page.getByRole("heading", { name: "Conectores", level: 1 })).toBeVisible();
  for (const g of ["Sumar ideas", "Contrastar"]) await expect(page.getByRole("heading", { name: new RegExp(g) }).first()).toBeVisible();
  await page.getByText("in fact", { exact: true }).first().click();
  await expect(page.getByText("De hecho", { exact: false }).first()).toBeVisible();

  await page.getByRole("button", { name: "Empezar" }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`${i + 1}/10`)).toBeVisible();
    await page.locator("button.option").first().click();
    await expect(page.getByRole("status").first()).toBeVisible();
    await page.getByRole("button", { name: /Siguiente|Ver resultado/ }).click();
  }
  await expect(page.getByText("Ronda terminada")).toBeVisible();
  expect((await sql().query("select count(distinct item_id)::int n from cards where user_id = $1 and (item_id like 'cnx-%' or item_id like 'voc-%' or item_id like 'phr-%' or item_id like 'idi-%')", [uid]))[0].n).toBeGreaterThan(0);
});
