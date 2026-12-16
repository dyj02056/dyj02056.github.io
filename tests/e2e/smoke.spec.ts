import { expect, test } from "@playwright/test";

test("메인에 헤드라인과 이름이 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /반드시 해결하는 신입 개발자/ })).toBeVisible();
  await expect(page.locator(".brand-name")).toHaveText("정성원");
});
