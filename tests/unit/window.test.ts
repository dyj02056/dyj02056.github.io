import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { clearWindowCache, initWindows, loadBody } from "../../src/lib/window";
import { resetMotionDom, stubIO, stubReducedMotion } from "./helpers";

const PAGE = `
  <a class="app" href="/projects/alpha/" data-window-open="alpha" data-title="Alpha 프로젝트"><span class="app-tile"></span>Alpha</a>
  <a class="app" href="/projects/beta/" data-window-open="beta" data-title="Beta 프로젝트"><span class="app-tile"></span>Beta</a>
  <a class="proof-tile" href="/projects/beta/" data-window-open="beta" data-title="Beta 프로젝트">964</a>
  <dialog id="app-window" aria-label="프로젝트 창">
    <div class="window-panel">
      <div class="titlebar" data-window-drag>
        <button type="button" class="dot dot--close" data-window-close aria-label="창 닫기"></button>
        <p class="win-title">project.app</p>
      </div>
      <div class="window-body" data-window-slot tabindex="-1"></div>
    </div>
  </dialog>`;

const detail = (slug: string, next: string) => `<!doctype html><html><body>
  <div class="window-body" data-window-body>
    <div class="project"><h1>${slug} 제목</h1><span data-count="1,492">1,492</span>
      <a href="/projects/${next}/" data-window-next="${next}" data-title="${next} 프로젝트">다음</a>
    </div>
  </div></body></html>`;

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const dialog = () => $<HTMLDialogElement>("#app-window");
const flush = () => new Promise((r) => setTimeout(r, 0));

function stubDialog() {
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  const orig = { showModal: proto.showModal, close: proto.close };
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  return () => Object.assign(proto, orig);
}

function stubFetch(fail = new Set<string>()) {
  const fn = vi.fn(async (href: string) => {
    const slug = href.split("/").filter(Boolean).pop()!;
    if (fail.has(slug)) return new Response("nope", { status: 500 });
    return new Response(detail(slug, slug === "alpha" ? "beta" : "alpha"), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("window", () => {
  let restoreDialog = () => {};
  let stop = () => {};

  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    stubIO();
    clearWindowCache();
    history.replaceState(null, "", "/");
    document.title = "홈";
    document.body.innerHTML = PAGE;
    document.documentElement.dataset.motion = "on";
    restoreDialog = stubDialog();
  });

  afterEach(() => {
    stop();
    stop = () => {};
    restoreDialog();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete document.documentElement.dataset.window;
  });

  test("loadBody: [data-window-body]의 내용만 꺼내고, 같은 주소는 한 번만 가져온다", async () => {
    const f = stubFetch();
    const a = await loadBody("/projects/alpha/");
    const b = await loadBody("/projects/alpha/");
    expect(a).toContain("alpha 제목");
    expect(a).not.toContain("<body");
    expect(b).toBe(a);
    expect(f).toHaveBeenCalledTimes(1);
  });

  test("loadBody: 실패하면 캐시하지 않아 다음에 다시 시도한다", async () => {
    const f = stubFetch(new Set(["alpha"]));
    await expect(loadBody("/projects/alpha/")).rejects.toThrow("HTTP 500");
    await expect(loadBody("/projects/alpha/")).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(2);
  });

  test("loadBody: 창 내용이 없는 페이지는 실패", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<p>x</p>")));
    await expect(loadBody("/projects/zzz/")).rejects.toThrow("data-window-body");
  });

  test("dialog가 없으면 아무것도 붙이지 않는다", () => {
    document.body.innerHTML = '<a data-window-open="alpha" href="/projects/alpha/">a</a>';
    stop = initWindows();
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
    $("a").dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  test("아이콘 클릭 → 창 열림, 주소·제목·내용이 바뀐다", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    expect(dialog().open).toBe(true);
    expect(location.pathname).toBe("/projects/alpha/");
    expect(history.state).toEqual({ win: "alpha" });
    expect(document.documentElement.hasAttribute("data-window")).toBe(true);
    expect($(".win-title").textContent).toBe("alpha.app");
    expect(dialog().getAttribute("aria-label")).toBe("Alpha 프로젝트");
    expect($("[data-window-slot]").textContent).toContain("여는 중");
    await flush();
    await flush();
    expect($("[data-window-slot] h1").textContent).toBe("alpha 제목");
    expect(document.title).toBe("Alpha 프로젝트 — 정성원 포트폴리오");
  });

  test("수정키 클릭·이미 처리된 클릭은 가로채지 않는다", () => {
    stubFetch();
    stop = initWindows();
    const ctrl = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    $(".app").dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(false);
  });

  test("창 안의 '다음 프로젝트'는 창을 닫지 않고 내용과 주소만 바꾼다(replaceState)", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    await flush();
    await flush();
    const len = history.length;
    $("[data-window-slot] [data-window-next]").click();
    expect(dialog().open).toBe(true);
    expect(location.pathname).toBe("/projects/beta/");
    expect(history.length).toBe(len);
    expect($(".win-title").textContent).toBe("beta.app");
    await flush();
    await flush();
    expect($("[data-window-slot] h1").textContent).toBe("beta 제목");
  });

  test("닫기 버튼 → 뒤로 가기로 주소를 되돌리고, 닫히면 정리 + 누른 아이콘에 포커스", async () => {
    stubFetch();
    stop = initWindows();
    const icon = $(".app");
    icon.click();
    await flush();
    const back = vi.spyOn(history, "back").mockImplementation(() => {
      history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    $("[data-window-close]").click();
    expect(back).toHaveBeenCalledOnce();
    await flush();
    expect(dialog().open).toBe(false);
    expect(location.pathname).toBe("/");
    expect($("[data-window-slot]").innerHTML).toBe("");
    expect(document.documentElement.hasAttribute("data-window")).toBe(false);
    expect(document.title).toBe("홈");
    expect(document.activeElement).toBe(icon);
  });

  test("Esc(cancel)도 같은 닫기 경로, 기본 닫힘은 막는다", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    const ev = new Event("cancel", { cancelable: true });
    dialog().dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(back).toHaveBeenCalledOnce();
  });

  test("바깥(dialog 자신) 클릭은 닫기, 창 안 클릭은 무시", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    $(".window-panel").click();
    expect(back).not.toHaveBeenCalled();
    dialog().click();
    expect(back).toHaveBeenCalledOnce();
  });

  test("우리 기록이 없으면(주소가 그대로) 바로 닫는다", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    history.replaceState(null, "", "/");
    const back = vi.spyOn(history, "back");
    $("[data-window-close]").click();
    await flush();
    expect(back).not.toHaveBeenCalled();
    expect(dialog().open).toBe(false);
  });

  test("브라우저가 강제로 닫아도 주소를 되돌리고, 그 popstate는 무시한다", async () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    const back = vi.spyOn(history, "back").mockImplementation(() => {
      history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    dialog().close();
    expect(back).toHaveBeenCalledOnce();
    expect(location.pathname).toBe("/");
    // 무시된 popstate 뒤에는 다시 정상 동작
    window.dispatchEvent(new PopStateEvent("popstate", { state: { win: "beta" } }));
    expect(dialog().open).toBe(true);
    expect($(".win-title").textContent).toBe("beta.app");
  });

  test("앞으로 가기(popstate에 win)면 기록을 더 쌓지 않고 연다", () => {
    stubFetch();
    stop = initWindows();
    const push = vi.spyOn(history, "pushState");
    window.dispatchEvent(new PopStateEvent("popstate", { state: { win: "beta" } }));
    expect(dialog().open).toBe(true);
    expect(push).not.toHaveBeenCalled();
    expect(dialog().getAttribute("aria-label")).toBe("Beta 프로젝트");
  });

  test("숫자 띠 타일로도 열린다", () => {
    stubFetch();
    stop = initWindows();
    $(".proof-tile").click();
    expect(dialog().open).toBe(true);
    expect($(".win-title").textContent).toBe("beta.app");
  });

  test("같은 창을 다시 열면 아무 일 없음", () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    const push = vi.spyOn(history, "pushState");
    const replace = vi.spyOn(history, "replaceState");
    window.dispatchEvent(new PopStateEvent("popstate", { state: { win: "alpha" } }));
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  test("내용을 못 가져오면 그 페이지로 이동한다", async () => {
    stubFetch(new Set(["alpha"]));
    const assign = vi.fn();
    vi.stubGlobal("location", { ...location, assign, pathname: location.pathname });
    stop = initWindows();
    $(".app").click();
    await flush();
    await flush();
    expect(assign).toHaveBeenCalledWith("/projects/alpha/");
  });

  test("마우스를 올리면 미리 가져온다", async () => {
    const f = stubFetch();
    stop = initWindows();
    $(".app").dispatchEvent(new Event("pointerover", { bubbles: true }));
    await flush();
    expect(f).toHaveBeenCalledWith("/projects/alpha/");
  });

  test("해제하면 열린 창을 닫고 클릭을 더 가로채지 않는다", () => {
    stubFetch();
    stop = initWindows();
    $(".app").click();
    stop();
    stop = () => {};
    expect(dialog().open).toBe(false);
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
    $(".app").dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  describe("좁은 화면: 제목 막대를 끌어내리면 닫힌다", () => {
    beforeEach(() => {
      vi.stubGlobal(
        "matchMedia",
        vi.fn((q: string) => ({ matches: q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} })),
      );
    });

    const pointer = (type: string, y: number) =>
      Object.assign(new Event(type, { bubbles: true }), { clientY: y, pointerId: 1 });

    test("110px 넘게 끌면 닫기", () => {
      stubFetch();
      stop = initWindows();
      $(".app").click();
      const back = vi.spyOn(history, "back").mockImplementation(() => {});
      const bar = $("[data-window-drag]");
      bar.dispatchEvent(pointer("pointerdown", 100));
      bar.dispatchEvent(pointer("pointermove", 180));
      expect($(".window-panel").style.transform).toBe("translateY(80px)");
      bar.dispatchEvent(pointer("pointermove", 240));
      bar.dispatchEvent(pointer("pointerup", 240));
      expect(back).toHaveBeenCalledOnce();
    });

    test("조금만 끌면 제자리로", () => {
      stubFetch();
      stop = initWindows();
      $(".app").click();
      const back = vi.spyOn(history, "back").mockImplementation(() => {});
      const bar = $("[data-window-drag]");
      bar.dispatchEvent(pointer("pointerdown", 100));
      bar.dispatchEvent(pointer("pointermove", 150));
      bar.dispatchEvent(pointer("pointerup", 150));
      expect(back).not.toHaveBeenCalled();
      expect($(".window-panel").style.transform).toBe("");
    });

    test("닫기 버튼에서 시작한 누름은 끌기가 아니다", () => {
      stubFetch();
      stop = initWindows();
      $(".app").click();
      $("[data-window-close]").dispatchEvent(pointer("pointerdown", 100));
      $("[data-window-drag]").dispatchEvent(pointer("pointermove", 300));
      expect($(".window-panel").style.transform).toBe("");
    });
  });
});
