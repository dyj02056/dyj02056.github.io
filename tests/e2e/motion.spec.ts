import { expect, test } from "@playwright/test";

test.describe("움직임 엔진", () => {
  test("섹션 클릭 → 열림·본문 보임, Space로 닫힘", async ({ page }) => {
    await page.goto("/");
    const b = page.getByRole("button", { name: /\/\/ 01 / });
    const body = page.locator(`#${await b.getAttribute("aria-controls")}`);
    await expect(body).toHaveJSProperty("inert", true);
    await b.click();
    await expect(b).toHaveAttribute("aria-expanded", "true");
    await expect(body).toHaveJSProperty("inert", false);
    await expect(body.locator(".line").first()).toBeVisible();
    await b.focus();
    await page.keyboard.press("Space");
    await expect(b).toHaveAttribute("aria-expanded", "false");
    await expect(body).toHaveJSProperty("inert", true);
  });

  test("섹션 버튼 Enter 키로 열림", async ({ page }) => {
    await page.goto("/");
    const b = page.getByRole("button", { name: /\/\/ 02 / });
    await b.focus();
    await page.keyboard.press("Enter");
    await expect(b).toHaveAttribute("aria-expanded", "true");
  });

  test("이미지·글꼴이 6초 늦어도(load 지연) 3초 안에 헤드라인·아이콘이 보인다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.route(/\.(webp|png|jpe?g|avif|svg|woff2?)(\?.*)?$/, async (r) => {
      await new Promise((res) => setTimeout(res, 6000));
      await r.continue().catch(() => {});
    });
    const t0 = Date.now();
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const intro = page.locator(".hl-line").first();
    await expect
      .poll(() => intro.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 3000 })
      .toBeGreaterThan(0.9);
    const card = page.locator("a.app").first();
    await card.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect
      .poll(() => card.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 3000 })
      .toBeGreaterThan(0.9);
    expect(Date.now() - t0).toBeLessThan(6000);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  });

  test("reduced-motion: 로드 직후 헤드라인·주석·강조가 최종 상태", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(page.locator("#typed")).toHaveText("AI·보안 프로젝트 7개를 두 달 반 동안 만들고, 검증합니다.", { timeout: 500 });
    await expect(page.locator("#typed")).toBeVisible();
    for (const m of await page.locator(".hero [data-reveal]").all()) await expect(m).toHaveClass(/\bis-on\b/);
  });

  test("움직임 켜짐: 헤드라인 → 주석 타자 → CTA 순서로 켜진다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
    await expect(page.locator(".hero .mark")).toHaveClass(/\bis-on\b/, { timeout: 3000 });
    await expect(page.locator("#typed")).toHaveAttribute("data-state", "done", { timeout: 8000 });
    await expect(page.locator("#typed")).toHaveText("AI·보안 프로젝트 7개를 두 달 반 동안 만들고, 검증합니다.");
    await expect(page.locator(".hero .cta")).toHaveClass(/\bis-on\b/);
    await expect(page.locator("html")).toHaveAttribute("data-motion-ready", "1");
  });

  test("움직임 끄기 → 새로고침 후에도 data-motion=off, 버튼 눌림", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const t = page.locator("[data-motion-toggle]");
    await expect(t).toHaveAttribute("aria-pressed", "false");
    await t.click();
    await expect(t).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(page.locator("[data-motion-toggle]")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#typed")).toHaveAttribute("data-state", "done");
  });

  test("앱 아이콘은 스크롤해 들어오면 보인다(opacity > 0.9)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const card = page.locator("a.app").first();
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() => card.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 4000 })
      .toBeGreaterThan(0.9);
  });

  test("fail-safe: 모듈 스크립트가 막혀도 2.5초 뒤 아이콘·주석이 보인다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.route(/\/_astro\/.*\.js(\?.*)?$/, (r) => r.abort());
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off", { timeout: 5000 });
    await expect(page.locator("html")).toHaveAttribute("data-failsafe", "");
    expect(await page.locator("html").getAttribute("data-motion-ready")).toBeNull();
    // I1: 접힌 이력서 섹션(05 → Q1)의 본문도 읽을 수 있다
    await expect(page.getByText("이중 전공을 접고 하나에 집중하다").first()).toBeVisible();
    const q1 = page.locator("#self-introduction .fold--sub").first();
    expect(await q1.locator(".fold-body").evaluate((el) => (el as HTMLElement).offsetHeight)).toBeGreaterThan(20);
    const card = page.locator("a.app").first();
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() => card.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 2000 })
      .toBeGreaterThan(0.9);
    await expect(page.locator("#typed")).toBeVisible();
  });

  test.describe("창 왕복", () => {
    test("끄기 → 창 페이지로 이동 → 여전히 data-motion=off", async ({ page }) => {
      await page.goto("/projects/login-watchdog/");
      await page.locator("[data-motion-toggle]").click();
      await page.locator(".cta-bar [data-window-next]").click();
      await expect(page).toHaveURL(/\/projects\/wifi-traffic\/$/);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    });

    test("창을 3번 열고 닫은 뒤 토글 1회 클릭에 aria-pressed가 정확히 1번 반전", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-motion-ready", "1");
      for (let i = 0; i < 3; i++) {
        await page.locator("a.app").first().click();
        await expect(page).toHaveURL(/\/projects\/[^/]+\/$/);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
        await expect(page.locator("#app-window")).toBeHidden();
      }
      const t = page.locator("[data-motion-toggle]");
      const before = await t.getAttribute("aria-pressed");
      await t.click();
      await expect(t).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
      const b = page.getByRole("button", { name: /\/\/ 01 / });
      await b.click();
      await expect(b).toHaveAttribute("aria-expanded", "true");
    });
  });
});
