import { test, expect } from "@playwright/test";
// Requires the app running (npm run dev) against a seeded database.
test("landing renders and packet preview navigates 1/2 to 2/2", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /References, ready/i })).toBeVisible();
  await expect(page.getByText("1 of 2 ready")).toBeVisible();
  await page.getByRole("button", { name: "Next packet state" }).click();
  await expect(page.getByText("2 of 2 ready")).toBeVisible();
});
test("login page offers magic link", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Email")).toBeVisible();
});
test("health endpoint responds", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
});
