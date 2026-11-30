import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ensureTestUser, sql, TEST_EMAIL } from "./helpers";

/** Vocabulario esencial (base de desarrollo): niveles A1–C2, lote que se estudia en una sesión y regalos que no se pueden cobrar sin ganarlos. */
let uid = "";
test.beforeAll(async () => {
  await clerkSetup();
  uid = await ensureTestUser();
  await sql().query("insert into profiles (user_id, name, onboarded_at, level) values ($1, 'Prueba', now(), 'A2') on conflict (user_id) do update set onboarded_at = coalesce(profiles.onboarded_at, now()), lives = 5", [uid]);
});
async function login(page: Page) {
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
}

test("vocabulario esencial: niveles, lote en sesión, solo palabras en el repaso y regalos protegidos", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page);
  await page.goto("/palabras?nivel=A1&lote=2");
  await expect(page.getByRole("heading", { name: "Vocabulario esencial" })).toBeVisible();
  for (const lv of ["A1", "A2", "B1", "B2", "C1", "C2"]) await expect(page.getByRole("link", { name: new RegExp(`^${lv}`) }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /A1 · Lote 2 de/ })).toBeVisible();
  await expect(page.locator(".word-card")).toHaveCount(25);
  // Sin corchetes de marcado en los ejemplos.
  expect(await page.locator(".word-ex").allTextContents()).not.toContainEqual(expect.stringMatching(/\[|\]/));
  // El lote abre una sesión de solo esas palabras.
  await page.getByRole("link", { name: /Estudiar \d+ palabras nuevas/ }).click();
  await expect(page).toHaveURL(/palabras=A1-2/);
  await expect(page.getByText("Expresión nueva").first()).toBeVisible();
  // Regalo de 50 palabras: sin haberlas dominado no se cobra.
  const r = await page.request.post("/api/words", { data: { action: "claim", n: 50 } });
  expect(r.status()).toBe(409);
  const bad = await page.request.post("/api/words", { data: { action: "claim", n: 7 } });
  expect(bad.status()).toBe(400);
  // Repaso «Solo palabras».
  await page.goto("/repaso?solo=palabras");
  await expect(page.getByRole("link", { name: "Solo palabras" })).toHaveAttribute("aria-current", "true");
});
