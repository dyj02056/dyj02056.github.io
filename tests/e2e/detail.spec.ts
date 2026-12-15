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

test.describe("프로젝트 상세", () => {
  for (const [i, slug] of slugs.entries()) {
    test(`직접 진입 ${slug}: h1·머리줄·이미지 alt/로드`, async ({ page }) => {
      const res = await page.goto(`/projects/${slug}/`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveText(titleOf(slug));
      await expect(page.locator(".head")).toContainText(`~/projects/${slug}.md`);
      await expect(page.locator(".head")).toContainText(`0${i + 1} / 07`);
      await expect(page.getByRole("link", { name: "← 원고로 돌아가기" })).toHaveAttribute("href", "/#projects");

      // 대표 사진 + 구조도는 반드시 있다
      await expect(page.locator(".photo--hero img")).toHaveCount(1);
      await expect(page.locator(".structure img")).toHaveCount(1);
      const imgs = page.locator("main img");
      expect(await imgs.count()).toBeGreaterThanOrEqual(2);
      for (const img of await imgs.all()) {
        await img.scrollIntoViewIfNeeded();
        expect((await img.getAttribute("alt"))?.trim()).toBeTruthy();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
      }
    });
  }

  test("구조도는 STRUCTURE 제목 바로 뒤, 수치 막대는 RESULT 제목 바로 뒤", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    const next = (id: string) =>
      page.locator(`#${id}`).evaluate((h) => h.nextElementSibling?.className ?? "");
    expect(await next("structure")).toContain("structure");
    expect(await next("result")).toContain("metrics");
    await expect(page.locator(".metric")).toHaveCount(4);
    await expect(page.locator(".metric [data-count]")).toHaveCount(2); // 비율 없는 수치만 카운트업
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
    await expect(page.locator(".detail-sub")).toContainText("<script>");
  });

  test("첫 원고엔 '이전'이 없고 마지막엔 '다음'이 없다, 가운데는 둘 다", async ({ page }) => {
    await page.goto(`/projects/${slugs[0]}/`);
    await expect(page.getByRole("link", { name: /이전 원고/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /다음 원고/ })).toHaveAttribute("href", `/projects/${slugs[1]}/`);
    await page.goto(`/projects/${slugs[6]}/`);
    await expect(page.getByRole("link", { name: /다음 원고/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /이전 원고/ })).toHaveAttribute("href", `/projects/${slugs[5]}/`);
    await page.goto(`/projects/${slugs[3]}/`);
    await page.getByRole("link", { name: /다음 원고/ }).click();
    await expect(page).toHaveURL(new RegExp(`/projects/${slugs[4]}/$`));
    await expect(page.locator("h1")).toHaveText(titleOf(slugs[4]));
  });

  // M12 안정화: 아래 두 테스트는 "스크립트가 붙었다"를 기다린 뒤에 움직인다.
  // - 붙기 전에 카드를 누르면 ClientRouter가 아니라 브라우저 전체 이동이 되어 data-back이 생기지 않는다.
  // - 뒤로 가기 직후엔 새 문서에 리스너가 아직 없다(astro:page-load 전). 그때 누른 클릭은 무시된다.
  // 고정 sleep 대신 <html data-motion-ready>(mountPage 성공 뒤에만 표시, swap마다 새 문서 속성으로 지워짐)를 기다린다.
  const mounted = (page: import("@playwright/test").Page) =>
    expect(page.locator("html")).toHaveAttribute("data-motion-ready", "1");

  test("메인 메모지 클릭 → 상세, 뒤로 → 섹션 05가 여전히 열린다(Review Focus 2)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await mounted(page);
    await page.locator('a.card[href="/projects/login-watchdog/"]').click();
    await expect(page).toHaveURL(/\/projects\/login-watchdog\/$/);
    await expect(page.locator("h1")).toHaveText("login-watchdog");
    await mounted(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/(#projects)?$/);
    await expect(page.locator("html")).toHaveAttribute("data-back", "");
    await mounted(page);
    // 뒤로 돌아오면 타자를 다시 하지 않는다: 이름·형광펜이 바로 최종 상태
    await expect(page.locator("#name")).toHaveText("정성원");
    await expect(page.locator(".hero .mark")).toHaveClass(/\bis-on\b/);
    const b = page.getByRole("button", { name: /\/\/ 05 / });
    await b.click();
    await expect(b).toHaveAttribute("aria-expanded", "true");
    // 다시 앞으로 가면 data-back은 지워진다
    await page.locator("a.card").first().click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/$/);
    await expect(page.locator("html")).not.toHaveAttribute("data-back", /.*/);
  });

  test("뒤로 가기: 돌아온 메인의 메모지 사진이 숨지 않는다(M2)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await mounted(page);
    await page.locator('a.card[href="/projects/login-watchdog/"]').click();
    await expect(page).toHaveURL(/\/projects\/login-watchdog\/$/);
    await mounted(page);
    await page.goBack();
    await expect(page.locator("html")).toHaveAttribute("data-back", "");
    const card = page.locator('a.card[href="/projects/login-watchdog/"]');
    const photo = card.locator(".photo");
    await expect
      .poll(() => card.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 300 })
      .toBeGreaterThan(0.9);
    await expect
      .poll(() => photo.evaluate((el) => getComputedStyle(el).clipPath), { timeout: 300 })
      .toBe("none");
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
          if (el.closest("script,style,noscript")) continue;
          if (parseFloat(getComputedStyle(el).fontSize) < 16) out.push(el.tagName);
        }
        return out;
      });
      expect(small, slug).toEqual([]);
    }
  });
});

test.describe("404", () => {
  test("없는 slug → 404 상태 + 종이 스타일 No such file", async ({ page }) => {
    const res = await page.goto("/projects/nope/");
    expect(res?.status()).toBe(404);
    await expect(page.locator(".sheet")).toBeVisible();
    await expect(page.getByText("$ cat page")).toBeVisible();
    await expect(page.getByText(/No such file/)).toBeVisible();
    const back = page.getByRole("link", { name: /원고로 돌아가기/ });
    await back.click();
    await expect(page).toHaveURL(/\/$/);
  });
});
