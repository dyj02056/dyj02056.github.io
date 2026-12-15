import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const slugs = [
  "ai-input-protection-gateway",
  "login-watchdog",
  "wifi-traffic",
  "multitude-llm",
  "local-llm-build",
  "ai-chatbot-widget",
  "doc-chatbot",
];

/** frontmatter의 shots 개수 */
const shotCount = (slug: string) => {
  const md = readFileSync(resolve(process.cwd(), `src/content/projects/${slug}.md`), "utf8");
  return (md.match(/^\s*-\s*src:/gm) ?? []).length;
};

/**
 * 빌드된 이미지 URL → 원본 식별자. astro:assets 출력 이름은 `<원본이름>.<원본해시>_<변환해시>.<확장자>`이므로
 * 변환 해시를 떼어 낸 `<원본이름>.<원본해시>`가 같으면 같은 원본이다.
 */
const sourceKey = (url: string) => {
  const m = url.match(/\/_astro\/([^/?#]+?)_[^/_.]+\.(?:avif|webp|png|jpe?g)/);
  return m ? m[1] : null;
};

async function imageUrls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const push = (s: string | null) => {
      if (s) for (const part of s.split(",")) out.push(part.trim().split(/\s+/)[0]);
    };
    document.querySelectorAll("main img").forEach((i) => push(i.getAttribute("src")));
    document.querySelectorAll("main img, main source").forEach((i) => push(i.getAttribute("srcset")));
    document.querySelectorAll<HTMLElement>("[data-full]").forEach((b) => push(b.dataset.full ?? null));
    return out;
  });
}

test.describe("사진", () => {
  test("상세 갤러리 사진 클릭 → 확대, 닫기 버튼 포커스, Esc → 닫히고 사진으로 포커스 복귀", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    const trigger = page.locator(".gallery .photo-zoom").first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const dialog = page.locator("#lightbox");
    await expect(dialog).toBeVisible();
    await expect(page.locator(".lightbox-close")).toBeFocused();
    const big = page.locator(".lightbox-img");
    await expect(big).toHaveAttribute("src", (await trigger.getAttribute("data-full"))!);
    await expect(big).toHaveAttribute("alt", (await trigger.locator("img").getAttribute("alt"))!);
    await expect.poll(() => big.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    // 확대 사진은 비율을 지킨다(늘어나 보이지 않음): 표시 비율 ≈ 원본 비율
    const ratio = await big.evaluate((el: HTMLImageElement) => {
      const cs = getComputedStyle(el);
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const shown = (el.clientWidth - pad) / (el.clientHeight - padV);
      return Math.abs(shown / (el.naturalWidth / el.naturalHeight) - 1);
    });
    expect(ratio).toBeLessThan(0.02);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("배경 클릭과 닫기 버튼으로도 닫히고 포커스가 돌아온다", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    const trigger = page.locator(".structure .photo-zoom");
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await expect(page.locator("#lightbox")).toBeVisible();
    await page.mouse.click(4, 4); // 화면 구석 = ::backdrop
    await expect(page.locator("#lightbox")).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter"); // 키보드로 다시 열기
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#lightbox")).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("확대 원본은 큰 폭 WebP(원본 PNG가 아님)", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    for (const full of await page.locator("[data-full]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.full!))) {
      expect(full).toMatch(/\.webp$/);
    }
  });

  for (const slug of slugs) {
    test(`${slug}: 대표·구조도는 확대 가능, 갤러리는 대표를 뺀 나머지(없으면 섹션 없음), AVIF·WebP`, async ({ page }) => {
      await page.goto(`/projects/${slug}/`);
      await expect(page.locator(".photo--hero .photo-zoom")).toHaveCount(1);
      await expect(page.locator(".structure .photo-zoom")).toHaveCount(1);
      const rest = shotCount(slug) - 1;
      if (rest > 0) {
        await expect(page.locator(".gallery .photo-zoom")).toHaveCount(rest);
        await expect(page.locator(".gallery figcaption").first()).toHaveText(/^↑ /);
      } else {
        await expect(page.locator(".gallery")).toHaveCount(0);
      }
      const pics = page.locator("main picture");
      expect(await pics.count()).toBe(shotCount(slug) + 1);
      for (const pic of await pics.all()) {
        await expect(pic.locator('source[type="image/avif"]')).toHaveCount(1);
        await expect(pic.locator('source[type="image/webp"]')).toHaveCount(1);
      }
      // 대표 사진만 eager
      await expect(page.locator(".photo--hero img")).toHaveAttribute("loading", "eager");
      await expect(page.locator(".structure img")).toHaveAttribute("loading", "lazy");
    });
  }

  test("메인 메모지 사진: Picture, 확대 버튼 없음(링크 안), 전환 이름 유지", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".card picture")).toHaveCount(7);
    await expect(page.locator(".card .photo-zoom")).toHaveCount(0);
    const names = await page
      .locator(".card .shot-slot")
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).viewTransitionName));
    expect(names).toEqual(slugs.map((s) => `shot-${s}`));
  });

  test("상세 대표 사진 전환 이름 유지", async ({ page }) => {
    await page.goto("/projects/wifi-traffic/");
    const name = await page.locator(".shot-slot").evaluate((e) => getComputedStyle(e).viewTransitionName);
    expect(name).toBe("shot-wifi-traffic");
  });

  test("제목은 전환 이름이 없다(글자를 늘려 잇지 않음)", async ({ page }) => {
    await page.goto("/");
    const cardNames = await page.locator(".card-title").evaluateAll((els) => els.map((e) => getComputedStyle(e).viewTransitionName));
    expect(new Set(cardNames)).toEqual(new Set(["none"]));
    await page.goto("/projects/wifi-traffic/");
    expect(await page.locator(".detail-title").evaluate((e) => getComputedStyle(e).viewTransitionName)).toBe("none");
  });

  test("메모지 → 상세: 머리 부분이 1초 안에 차례로 다 보인다", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('html[data-motion-ready="1"]');
    const link = page.locator('a.card[href="/projects/login-watchdog/"]');
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => link.evaluate((el) => +getComputedStyle(el).opacity)).toBeGreaterThan(0.9);
    await link.click();
    await page.waitForURL("**/projects/login-watchdog/");
    const sel = [".back", ".detail-title", ".detail-meta", ".detail-sub", ".tags"];
    for (const s of sel) {
      await expect
        .poll(() => page.locator(s).first().evaluate((el) => +getComputedStyle(el).opacity), { timeout: 1000 })
        .toBeGreaterThan(0.99);
    }
  });

  test("사이트 전체(메인+상세 7장)의 고유 이미지 원본 ≥ 18 (스크린샷 11 + 구조도 7)", async ({ page }) => {
    const keys = new Set<string>();
    for (const path of ["/", ...slugs.map((s) => `/projects/${s}/`)]) {
      await page.goto(path);
      for (const url of await imageUrls(page)) {
        const k = sourceKey(url);
        if (k) keys.add(k);
      }
    }
    expect(keys.size).toBeGreaterThanOrEqual(18);
  });
});
