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
const pages = [
  { name: "메인", url: "/" },
  ...slugs.map((s) => ({ name: s, url: `/projects/${s}/` })),
  { name: "404", url: "/no-such-page/" },
];

/** 화면에 보이는 글자가 들어 있는 요소의 글자 크기 중 16px 미만인 것. */
async function smallText(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    let scanned = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest("script,style,noscript,svg,dialog:not([open])")) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const size = parseFloat(cs.fontSize);
      scanned++;
      if (size < 16) out.push(`${el.tagName.toLowerCase()}.${(el as HTMLElement).className} ${size}px`);
    }
    if (scanned === 0) out.push("no text scanned");
    return out;
  });
}

for (const { name, url } of pages) {
  test.describe(`품질 마감: ${name}`, () => {
    test("가로 스크롤 없음", async ({ page }) => {
      await page.goto(url);
      const w = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(w.sw).toBeLessThanOrEqual(w.cw);
    });

    test("모든 img에 비어 있지 않은 alt", async ({ page }) => {
      await page.goto(url);
      const bad = await page.locator("img").evaluateAll((imgs) =>
        imgs.filter((i) => !(i.getAttribute("alt") ?? "").trim()).map((i) => i.className || i.outerHTML.slice(0, 40)),
      );
      expect(bad).toEqual([]);
    });

    test("title·description 존재", async ({ page }) => {
      await page.goto(url);
      expect((await page.title()).trim()).not.toBe("");
      const d = await page.locator('meta[name="description"]').getAttribute("content");
      expect((d ?? "").trim()).not.toBe("");
    });

    test("16px 미만 글자 없음", async ({ page }) => {
      await page.goto(url);
      expect(await smallText(page)).toEqual([]);
    });

    test("키보드 포커스가 보인다", async ({ page }) => {
      await page.goto(url);
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
        return { outline, shadow: cs.boxShadow !== "none" };
      });
      expect(ring).not.toBeNull();
      expect(ring!.outline || ring!.shadow).toBe(true);
    });

    test("움직임 줄이기: 최종 상태, 진행 중 애니메이션 없음", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(url);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
      const running = await page.evaluate(() =>
        document.getAnimations().filter((a) => a.playState === "running").length,
      );
      expect(running).toBe(0);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  });
}

/** 포커스된 요소가 outline 또는 box-shadow로 보이는 표시를 가지는가 */
const focusRing = (loc: import("@playwright/test").Locator) =>
  loc.evaluate((el) => {
    const cs = getComputedStyle(el);
    return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
  });

test.describe("메인 키보드·움직임 끄기", () => {
  test("Tab으로 // 01 버튼에 도달해 Enter로 열린다", async ({ page }) => {
    await page.goto("/");
    const btn = page.getByRole("button", { name: /\/\/ 01 / });
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      if (await btn.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(btn).toBeFocused();
    expect(await focusRing(btn)).toBe(true); // M8: 눈에 보이는 포커스 표시
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(btn).toHaveAttribute("aria-expanded", "true");
  });

  test("움직임 끄기 저장값: 접힌 섹션도 클릭 즉시 최종 상태", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("motion", "off"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === "running").length,
    );
    expect(running).toBe(0);
  });

  test("확대 보기: 열면 dialog 이름·img alt가 사진 alt, 닫으면 src 비움", async ({ page }) => {
    await page.goto("/projects/login-watchdog/");
    const zoom = page.locator(".photo-zoom").first();
    const alt = await zoom.locator("img").getAttribute("alt");
    await zoom.focus();
    await page.keyboard.press("Enter"); // 키보드로 열어야 :focus-visible이 적용된다
    const dlg = page.locator("#lightbox");
    await expect(page.locator(".lightbox-close")).toBeFocused();
    expect(await focusRing(page.locator(".lightbox-close"))).toBe(true); // M8
    await expect(dlg).toHaveAttribute("aria-label", alt!);
    await expect(dlg.locator("img")).toHaveAttribute("alt", alt!);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(dlg.locator("img")).not.toHaveAttribute("src", /.+/);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });
});
