import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

/** frontmatter의 title (따옴표 안 문자열) */
const titleOf = (slug: string) => {
  const md = readFileSync(resolve(process.cwd(), `src/content/projects/${slug}.md`), "utf8");
  return JSON.parse(md.match(/^title:\s*(".*")\s*$/m)![1]) as string;
};

test.describe("프로젝트 창 페이지(주소로 바로 열기)", () => {
  for (const [i, slug] of slugs.entries()) {
    test(`직접 진입 ${slug}: h1·창 제목·이미지 alt/로드·CTA`, async ({ page }) => {
      const res = await page.goto(`/projects/${slug}/`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveText(titleOf(slug));
      await expect(page.locator(".window--page .win-title")).toHaveText(`${slug}.app`);
      await expect(page.getByRole("link", { name: "창 닫고 바탕화면으로 돌아가기" })).toHaveAttribute("href", "/#projects");

      await expect(page.locator(".photo--hero img")).toHaveCount(1);
      await expect(page.locator(".structure img")).toHaveCount(1);
      for (const img of await page.locator("main img").all()) {
        await img.scrollIntoViewIfNeeded();
        expect((await img.getAttribute("alt"))?.trim()).toBeTruthy();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
      }

      // 다음 프로젝트는 끝에서 처음으로 돈다
      const next = slugs[(i + 1) % slugs.length];
      await expect(page.locator(".cta-bar [data-window-next]")).toHaveAttribute("href", `/projects/${next}/`);
      await expect(page.locator(".cta-bar").getByRole("link", { name: /코드 보기/ })).toHaveAttribute("href", /^https:\/\/github\.com\//);
    });
  }

  test("구조도는 구조 제목 바로 뒤, 수치 막대는 근거 제목 바로 뒤", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    const next = (id: string) => page.locator(`#${id}`).evaluate((h) => h.nextElementSibling?.className ?? "");
    expect(await next("structure")).toContain("structure");
    expect(await next("result")).toContain("metrics");
    await expect(page.locator(".metric")).toHaveCount(4);
    await expect(page.locator(".metric [data-count]")).toHaveCount(2);
    await expect(page.locator("#why .h-ko")).toHaveText("문제");
    await expect(page.locator("#features .h-ko")).toHaveText("해결");
    await expect(page.locator("#result .h-ko")).toHaveText("근거");
  });

  test("수치 카운트업은 끝나면 원문 그대로(1,492개 통과)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects/login-watchdog/");
    const v = page.locator('[data-count="1,492개 통과"]');
    await v.scrollIntoViewIfNeeded();
    await expect(v).toHaveText("1,492개 통과", { timeout: 4000 });
  });

  test("ai-chatbot-widget 부제의 <script>는 글자로 보인다", async ({ page }) => {
    await page.goto("/projects/ai-chatbot-widget/");
    await expect(page.locator(".project-sub")).toContainText("<script>");
  });

  test("창 페이지의 '다음 프로젝트'는 평범한 링크로 이동한다", async ({ page }) => {
    await page.goto("/projects/multitude-llm/");
    await expect(page.locator("html")).toHaveAttribute("data-motion-ready", "1");
    await page.locator(".cta-bar [data-window-next]").click();
    await expect(page).toHaveURL(/\/projects\/local-llm-build\/$/);
    await expect(page.locator("h1")).toHaveText(titleOf("local-llm-build"));
  });

  test("상세 페이지 개인정보 금지 문자열 없음", async ({ page }) => {
    const list = loadBlocklist();
    for (const slug of slugs) {
      await page.goto(`/projects/${slug}/`);
      const text = await page.locator("body").innerText();
      const html = await page.content();
      expect(blockedIndexes(text + "\n" + html, list), slug).toEqual([]);
    }
  });

  test("상세 페이지 375px 가로 스크롤 없음·16px 미만 글자 없음", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const slug of slugs) {
      await page.goto(`/projects/${slug}/`);
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw, slug).toBeLessThanOrEqual(cw);
      const small = await page.evaluate(() => {
        const out: string[] = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode as Text;
          if (!n.textContent?.trim()) continue;
          const el = n.parentElement!;
          if (el.closest("script,style,noscript,svg")) continue;
          if (parseFloat(getComputedStyle(el).fontSize) < 16) out.push(el.tagName);
        }
        return out;
      });
      expect(small, slug).toEqual([]);
    }
  });
});

test.describe("404", () => {
  test("없는 slug → 404 상태 + 유리 패널 No such file", async ({ page }) => {
    const res = await page.goto("/projects/nope/");
    expect(res?.status()).toBe(404);
    await expect(page.locator(".missing")).toBeVisible();
    await expect(page.getByText(/No such file/)).toBeVisible();
    await page.getByRole("link", { name: /바탕화면으로 돌아가기/ }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
