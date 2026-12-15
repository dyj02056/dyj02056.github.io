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

test.describe("메인 원고", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("(a) h1은 정성원", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("정성원");
  });

  test("(b) // 01 ~ // 06 섹션 버튼 6개, 모두 닫힘", async ({ page }) => {
    const buttons = page.getByRole("button", { name: /\/\/ 0[1-6] / });
    await expect(buttons).toHaveCount(6);
    for (let i = 1; i <= 6; i++) {
      const b = page.getByRole("button", { name: new RegExp(`// 0${i} `) });
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toHaveAttribute("aria-controls", /.+-body$/);
    }
  });

  test("(c) 메모지 링크 7개가 /projects/<slug>/ 로", async ({ page }) => {
    const cards = page.locator("a.card");
    await expect(cards).toHaveCount(7);
    const hrefs = await cards.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual(slugs.map((s) => `/projects/${s}/`));
  });

  test("(d) 본문 p 글자 크기", async ({ page }) => {
    const min = test.info().project.name === "mobile" ? 18 : 20;
    const sizes = await page
      .locator("main p")
      .evaluateAll((ps) =>
        ps.filter((p) => !p.closest(".card")).map((p) => parseFloat(getComputedStyle(p).fontSize)),
      );
    expect(sizes.length).toBeGreaterThan(0);
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(min);
  });

  test("어떤 글자도 16px 미만이 아니다", async ({ page }) => {
    const small = await page.evaluate(() => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode as Text;
        if (!n.textContent?.trim()) continue;
        const el = n.parentElement!;
        if (el.closest("script,style,noscript")) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 16) out.push(`${el.tagName}.${el.className}:${fs}`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });

  test("(f) 페이지 텍스트에 금지 문자열 없음", async ({ page }) => {
    const text = await page.evaluate(() => document.documentElement.textContent ?? "");
    const html = await page.content();
    const list = loadBlocklist();
    expect(blockedIndexes(text, list)).toEqual([]);
    expect(blockedIndexes(html, list)).toEqual([]);
  });

  test("가로 스크롤 없음", async ({ page }) => {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
});

test.describe("JS 꺼짐", () => {
  test.use({ javaScriptEnabled: false });

  test("(e) 05 섹션 본문의 Q1이 보인다", async ({ page }) => {
    await page.goto("/");
    const body = page.locator("#self-introduction-body");
    await expect(body.getByText(/^Q1/).first()).toBeVisible();
  });

  test("(g) 01 personal의 GitHub 링크가 클릭 가능", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("#personal-body").getByRole("link", { name: /github/i });
    await expect(link).toBeVisible();
    await expect(link).toBeEnabled();
    await expect(link).toHaveAttribute("href", "https://github.com/dyj02056");
    await link.click({ trial: true });
  });
});
