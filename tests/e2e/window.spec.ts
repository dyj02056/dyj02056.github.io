import { expect, test, type Page } from "@playwright/test";

/** 스크립트가 붙은 뒤에 움직인다(붙기 전 클릭은 평범한 링크 이동이 된다). */
const mounted = (page: Page) => expect(page.locator("html")).toHaveAttribute("data-motion-ready", "1");

test.describe("프로그램 창", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await mounted(page);
  });

  test("첫 화면에서 클릭 두 번(CTA → 아이콘) 안에 창이 열린다", async ({ page }) => {
    await page.getByRole("link", { name: /프로젝트 7개 바로 열어보기/ }).click();
    const icon = page.locator('a.app[data-window-open="login-watchdog"]');
    await expect(icon).toBeInViewport();
    await icon.click();
    const dlg = page.locator("#app-window");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/login-watchdog\/$/);
    await expect(dlg.locator("h1")).toHaveText("login-watchdog");
    await expect(dlg.locator(".win-title")).toHaveText("login-watchdog.app");
    await expect(dlg).toHaveAttribute("aria-label", "login-watchdog");
    await expect(page).toHaveTitle(/^login-watchdog — /);
    // 창 안: 문제 → 구조 → 해결 → 근거 순서
    const heads = await dlg.locator(".prose h2 .h-ko").allTextContents();
    expect(heads.slice(0, 4)).toEqual(["문제", "구조", "해결", "근거"]);
    // 창 안의 수치도 카운트업 후 원문 그대로
    const v = dlg.locator('[data-count="1,492개 통과"]');
    await v.scrollIntoViewIfNeeded();
    await expect(v).toHaveText("1,492개 통과", { timeout: 4000 });
    // 하단 CTA
    const bar = dlg.locator(".cta-bar");
    await expect(bar.getByRole("link", { name: /코드 보기/ })).toHaveAttribute("href", "https://github.com/dyj02056/login-watchdog");
    await expect(bar.getByRole("link", { name: /다음 프로젝트/ })).toBeVisible();
  });

  test("열면 닫기 점에 포커스, Esc로 닫으면 주소가 돌아오고 아이콘으로 포커스", async ({ page }) => {
    const icon = page.locator('a.app[data-window-open="wifi-traffic"]');
    await icon.scrollIntoViewIfNeeded();
    await icon.click();
    await expect(page.locator("[data-window-close]")).toBeFocused();
    await expect(page.locator(".dock")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(page.locator("#app-window")).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
    await expect(icon).toBeFocused();
    await expect(page).toHaveTitle(/^정성원 — /);
  });

  test("뒤로 가기로 닫히고, 앞으로 가기로 다시 열린다", async ({ page }) => {
    await page.locator('a.app[data-window-open="doc-chatbot"]').click();
    await expect(page.locator("#app-window")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#app-window")).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
    await page.goForward();
    await expect(page.locator("#app-window")).toBeVisible();
    await expect(page.locator("#app-window h1")).toHaveText(/회사 문서 AI 챗봇/);
  });

  test("닫기 점·바깥 클릭으로도 닫힌다", async ({ page }) => {
    const dlg = page.locator("#app-window");
    await page.locator('a.app[data-window-open="multitude-llm"]').click();
    await expect(dlg.locator("h1")).toBeVisible();
    await page.locator("[data-window-close]").click();
    await expect(dlg).toBeHidden();
    await page.locator('a.app[data-window-open="multitude-llm"]').click();
    await expect(dlg.locator("h1")).toBeVisible();
    await page.mouse.click(3, 3);
    await expect(dlg).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test("다음 프로젝트: 창은 그대로, 내용·주소만 바뀌고 뒤로 가기 한 번에 닫힌다", async ({ page }) => {
    const dlg = page.locator("#app-window");
    await page.locator('a.app[data-window-open="ai-chatbot-widget"]').click();
    await expect(dlg.locator("h1")).toHaveText(/AI 챗봇 위젯/);
    await dlg.getByRole("link", { name: /다음 프로젝트/ }).click();
    await expect(dlg.locator("h1")).toHaveText(/회사 문서 AI 챗봇/);
    await expect(page).toHaveURL(/\/projects\/doc-chatbot\/$/);
    await expect(dlg).toBeVisible();
    await page.goBack();
    await expect(dlg).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test("숫자 근거 타일도 해당 창을 연다", async ({ page }) => {
    await page.locator('.proof-tile[data-window-open="local-llm-build"]').click();
    await expect(page.locator("#app-window h1")).toHaveText(/local_LLM_build/);
  });

  test("창 안 사진 확대(라이트박스)는 창 위에 뜨고, Esc는 확대만 닫는다", async ({ page }) => {
    const dlg = page.locator("#app-window");
    await page.locator('a.app[data-window-open="login-watchdog"]').click();
    const zoom = dlg.locator(".photo--hero .photo-zoom");
    await zoom.click();
    await expect(page.locator("#lightbox")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#lightbox")).toBeHidden();
    await expect(dlg).toBeVisible();
  });

  test("새로고침하면 그 주소의 창 페이지가 열린 상태로 보인다", async ({ page }) => {
    await page.locator('a.app[data-window-open="login-watchdog"]').click();
    await expect(page).toHaveURL(/\/projects\/login-watchdog\/$/);
    await page.reload();
    await expect(page.locator(".window--page h1")).toHaveText("login-watchdog");
    await expect(page.getByRole("link", { name: "창 닫고 바탕화면으로 돌아가기" })).toHaveAttribute("href", "/#projects");
  });
});

test.describe("프로그램 창: 움직임 줄이기", () => {
  test("크기 변화 없이 바로 열리고 닫힌다(진행 중 애니메이션 없음)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await mounted(page);
    await page.locator('a.app[data-window-open="login-watchdog"]').click();
    await expect(page.locator("#app-window h1")).toBeVisible();
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    expect(running).toBe(0);
    await page.keyboard.press("Escape");
    await expect(page.locator("#app-window")).toBeHidden();
  });
});
