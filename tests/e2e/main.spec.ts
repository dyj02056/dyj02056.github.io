import { expect, test } from "@playwright/test";
import { blockedIndexes, loadBlocklist } from "../privacy/blocklist";

const slugs = [
  "ai-input-protection-gateway",
  "login-watchdog",
  "wifi-traffic",
  "multitude-llm",
  "local-llm-build",
  "ai-chatbot-widget",
  "doc-chatbot",
];

test.describe("메인 랜딩", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("(a) 첫 화면: 헤드라인·주석·CTA 2개가 한 화면 안에 보인다", async ({ page }) => {
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveText("막히면 돌아가더라도, 반드시 해결하는 신입 개발자");
    await expect(page.locator(".hero .comment")).toContainText("AI·보안 프로젝트 7개를 두 달 반 동안 만들고, 검증합니다.");
    const primary = page.getByRole("link", { name: /프로젝트 7개 바로 열어보기/ });
    const github = page.locator(".hero").getByRole("link", { name: "GitHub에서 코드 확인하기" });
    await expect(primary).toHaveAttribute("href", "#projects");
    await expect(github).toHaveAttribute("href", "https://github.com/dyj02056");
    const vh = page.viewportSize()!.height;
    for (const el of [h1, page.locator(".hero .comment"), primary, github]) {
      await expect(el).toBeVisible();
      const box = (await el.boundingBox())!;
      expect(box.y + box.height, "첫 화면 안").toBeLessThanOrEqual(vh);
    }
  });

  test("(b) 숫자 근거 띠 4개가 각 프로젝트 창으로 이어진다", async ({ page }) => {
    const tiles = page.locator(".proof-tile");
    await expect(tiles).toHaveCount(4);
    expect(await tiles.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([
      "/projects/ai-input-protection-gateway/",
      "/projects/login-watchdog/",
      "/projects/local-llm-build/",
      "/projects/wifi-traffic/",
    ]);
  });

  test("(c) 앱 아이콘 7개가 /projects/<slug>/ 로, 결과 한 줄이 늘 보인다", async ({ page }) => {
    const apps = page.locator("a.app");
    await expect(apps).toHaveCount(7);
    expect(await apps.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(slugs.map((s) => `/projects/${s}/`));
    await apps.first().scrollIntoViewIfNeeded();
    await expect(page.locator(".app-hl").first()).toBeVisible();
  });

  test("(d) 분야 탭: 보안을 고르면 보안이 아닌 아이콘이 흐려진다", async ({ page }) => {
    await page.getByRole("button", { name: "보안" }).click();
    await expect(page.getByRole("button", { name: "보안" })).toHaveAttribute("aria-pressed", "true");
    const dimmed = await page.locator("a.app").evaluateAll((as) =>
      as.filter((a) => a.classList.contains("is-dim")).map((a) => (a as HTMLElement).dataset.windowOpen),
    );
    expect(dimmed).toEqual(["multitude-llm", "local-llm-build", "ai-chatbot-widget", "doc-chatbot"]);
    await page.getByRole("button", { name: "전체" }).click();
    await expect(page.locator("a.app.is-dim")).toHaveCount(0);
  });

  test("(e) 섹션 순서: 히어로 → 근거 → 프로젝트 → 강점 → 기술 → 이력 → 연락", async ({ page }) => {
    const order = await page.locator("main > section").evaluateAll((ss) => ss.map((s) => s.id || s.className.split(" ")[0]));
    expect(order).toEqual(["hero", "proof", "projects", "strengths", "skills", "resume", "contact"]);
  });

  test("(f) 이력 서랍: // 01 ~ // 05 버튼 5개, 모두 닫힘", async ({ page }) => {
    const buttons = page.getByRole("button", { name: /\/\/ 0[1-5] / });
    await expect(buttons).toHaveCount(5);
    for (const b of await buttons.all()) {
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toHaveAttribute("aria-controls", /.+-body$/);
    }
  });

  test("(g) 강점 3개와 연락 패널", async ({ page }) => {
    await expect(page.locator(".strength")).toHaveCount(3);
    await expect(page.locator("#strengths-title")).toContainText("무엇을 만들지와 맞는지는 제가 정합니다");
    const contact = page.locator("#contact");
    await expect(contact.getByRole("link", { name: /메일 보내기/ })).toHaveAttribute("href", /^mailto:/);
    await expect(contact.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/dyj02056");
  });

  test("(h) 연락 독: 첫 화면에선 숨고, 지나가면 보인다", async ({ page }) => {
    const dock = page.locator(".dock");
    await expect(dock).toBeHidden();
    await page.locator("#strengths").scrollIntoViewIfNeeded();
    await expect(dock).toBeVisible();
    await expect(dock.getByRole("link", { name: "메일 보내기" })).toHaveAttribute("href", /^mailto:/);
  });

  test("어떤 글자도 16px 미만이 아니다", async ({ page }) => {
    const small = await page.evaluate(() => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode as Text;
        if (!n.textContent?.trim()) continue;
        const el = n.parentElement!;
        if (el.closest("script,style,noscript,svg")) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 16) out.push(`${el.tagName}.${el.className}:${fs}`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });

  test("페이지 텍스트에 금지 문자열 없음", async ({ page }) => {
    const text = await page.evaluate(() => document.documentElement.textContent ?? "");
    const html = await page.content();
    const list = loadBlocklist();
    expect(blockedIndexes(text, list)).toEqual([]);
    expect(blockedIndexes(html, list)).toEqual([]);
  });

  test("가로 스크롤 없음", async ({ page }) => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });
});

test.describe("JS 꺼짐", () => {
  test.use({ javaScriptEnabled: false });

  test("05 섹션 본문의 Q1이 보인다", async ({ page }) => {
    await page.goto("/");
    const body = page.locator("#self-introduction-body");
    await expect(body.getByText(/^Q1/).first()).toBeVisible();
  });

  test("01 personal의 GitHub 링크가 클릭 가능", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("#personal-body").getByRole("link", { name: /github/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "https://github.com/dyj02056");
  });

  test("아이콘은 평범한 링크라 상세 창 페이지로 간다", async ({ page }) => {
    await page.goto("/");
    await page.locator('a.app[href="/projects/login-watchdog/"]').click();
    await expect(page).toHaveURL(/\/projects\/login-watchdog\/$/);
    await expect(page.locator("h1")).toHaveText("login-watchdog");
  });
});
