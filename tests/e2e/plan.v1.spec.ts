import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";
import { ensureTestUser, sql, TEST_EMAIL } from "./helpers";

/** Plan del día en Inicio y recorrido nuevo para quien ya había visto el anterior. */
let userId = "";
test.beforeAll(async () => {
  await clerkSetup();
  userId = await ensureTestUser();
  await sql().query("insert into profiles (user_id, name, onboarded_at, level) values ($1, 'Prueba', now(), 'B1') on conflict (user_id) do update set onboarded_at = coalesce(profiles.onboarded_at, now())", [userId]);
});

test("Inicio: tarjeta «Tu plan de hoy» con cinco pasos, el tema del día y el recorrido nuevo una sola vez", async ({ page }) => {
  test.setTimeout(150_000);
  // Como alguien que vio el recorrido viejo (sin versión).
  await sql().query("update profiles set settings = (coalesce(settings, '{}'::jsonb) - 'tourV') || '{\"tour\": true}'::jsonb where user_id = $1", [userId]);
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  await page.goto("/hoy");
  const tour = page.getByRole("dialog");
  await expect(tour.getByRole("heading", { name: /^¡Hola!/ })).toBeVisible();
  await tour.getByRole("button", { name: "Siguiente" }).click();
  await expect(tour.getByRole("heading", { name: "Tu día en tres momentos" })).toBeVisible();
  await tour.getByRole("button", { name: "Saltar" }).click();
  await expect(tour).toHaveCount(0);

  const card = page.getByRole("region", { name: "Tu plan de hoy" });
  await expect(card.getByRole("listitem").filter({ has: page.locator(".plan-step-link") })).toHaveCount(5);
  await expect(card.getByText(/^Hoy toca/)).toBeVisible();
  await expect(card.getByRole("list", { name: "Tema de cada día" }).getByRole("listitem")).toHaveCount(7);
  await expect(card.locator('[aria-current="date"]')).toHaveCount(1);

  // Al volver ya no aparece el recorrido.
  await expect.poll(async () => (await sql().query("select settings->>'tourV' as v from profiles where user_id = $1", [userId]))[0].v).toBe("2");
  await page.reload();
  await expect(card).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("plan: quedarse en la charla la marca como hecha", async ({ page }) => {
  test.setTimeout(150_000);
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: TEST_EMAIL });
  const r = await page.request.post("/api/plan", { data: { step: "charla" } });
  expect(r.ok()).toBe(true);
  expect((await page.request.post("/api/plan", { data: { step: "otro" } })).status()).toBe(400);
  const [row] = await sql().query("select settings->'plan' as p from profiles where user_id = $1", [userId]);
  expect(row.p.done).toContain("charla");
  await page.goto("/hoy");
  await expect(page.getByRole("region", { name: "Tu plan de hoy" }).locator(".plan-step.is-done", { hasText: "Platica con tu mascota" })).toBeVisible();
});
