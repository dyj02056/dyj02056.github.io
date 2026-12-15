import { expect, test } from "@playwright/test";

test("메인에 이름이 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "정성원" })).toBeVisible();
});
