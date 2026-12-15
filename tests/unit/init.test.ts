import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mountPage, runHero, setup } from "../../src/lib/init";
import { setMotionOff } from "../../src/lib/motion-pref";
import { FakeIO, resetMotionDom, stubIO, stubReducedMotion } from "./helpers";

const PAGE = `
  <div class="hero" data-sequence>
    <p><span id="cmd">whoami</span></p>
    <h1><span id="name">정성원</span><span class="caret"></span></h1>
    <p><span class="mark" data-reveal>AI</span></p>
    <span class="note" data-reveal>memo</span>
  </div>
  <section class="fold" data-fold id="s1">
    <button class="fold-toggle" aria-expanded="false" aria-controls="s1-body">x</button>
    <div id="s1-body" class="fold-body"><div class="flap"><p class="line">1</p></div></div>
  </section>
  <button type="button" aria-pressed="false" data-motion-toggle>움직임 끄기</button>`;

const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const on = (s: string) => $(s).classList.contains("is-on");

describe("init", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    stubIO();
    vi.useFakeTimers();
    document.body.innerHTML = PAGE;
    document.documentElement.dataset.motion = "on";
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("runHero: 비우고 → whoami → 정성원 → 형광펜 → 메모 순서", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    // 대기 중에는 HTML의 완성 텍스트 그대로
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    await vi.advanceTimersByTimeAsync(899);
    expect($("#cmd").textContent).toBe("whoami");
    await vi.advanceTimersByTimeAsync(1); // t=900: 타자 시작 직전에 비움
    expect($("#cmd").textContent).toBe("w");
    expect($("#name").textContent).toBe("");
    expect($("h1").getAttribute("aria-label")).toBe("정성원");
    await vi.advanceTimersByTimeAsync(300); // t=1200
    expect($("#cmd").textContent).toBe("whoami");
    expect(on(".mark")).toBe(false);
    await vi.advanceTimersByTimeAsync(800); // t=2000
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark")).toBe(true);
    await vi.runAllTimersAsync();
    await p;
    expect(on(".note")).toBe(true);
    // 끝나면 글자별 <span>을 걷어 낸다: 남겨 두면 접근성 이름이 "정 성 원"으로 읽힌다
    expect($("#name").children).toHaveLength(0);
    expect($("#cmd").children).toHaveLength(0);
    expect($("#name").textContent).toBe("정성원");
    expect($("h1").hasAttribute("aria-label")).toBe(false);
  });

  test("runHero: motion off면 텍스트에 손대지 않음", async () => {
    setMotionOff(true);
    $("#cmd").innerHTML = "whoami<!--x-->";
    await runHero(document, new AbortController().signal);
    expect($("#cmd").innerHTML).toBe("whoami<!--x-->");
  });

  test("runHero: 도중 abort → 즉시 최종 상태", async () => {
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    await vi.advanceTimersByTimeAsync(1000);
    ac.abort();
    await p;
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark") && on(".note")).toBe(true);
  });

  test("runHero: #cmd가 없으면 아무것도 안 함", async () => {
    document.body.innerHTML = "<p>detail</p>";
    await runHero(document, new AbortController().signal);
    expect(document.body.innerHTML).toBe("<p>detail</p>");
  });

  test("mountPage: 움직임을 끄면 타자 중단 + 최종 상태", async () => {
    const stop = mountPage();
    await vi.advanceTimersByTimeAsync(1000);
    $("[data-motion-toggle]").click();
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark")).toBe(true);
    stop();
  });

  test("mountPage를 3번 붙였다 떼도 토글 1회 클릭에 aria-pressed는 1번만 반전", () => {
    for (let i = 0; i < 3; i++) mountPage()();
    const stop = mountPage();
    const b = $("[data-motion-toggle]");
    b.click();
    expect(b.getAttribute("aria-pressed")).toBe("true");
    $(".fold-toggle").click();
    expect($(".fold-toggle").getAttribute("aria-expanded")).toBe("true");
    stop();
  });

  test("runHero: 대기 중 abort → 텍스트 그대로, 형광펜·메모 켜짐", async () => {
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    await vi.advanceTimersByTimeAsync(400);
    ac.abort();
    await p;
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark") && on(".note")).toBe(true);
  });

  test("mountPage: runHero가 예외를 던져도 최종 상태", async () => {
    const stop = mountPage();
    // 타자 도중 대상 요소를 망가뜨려 예외를 유도
    await vi.advanceTimersByTimeAsync(900);
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("boom");
    });
    await vi.runAllTimersAsync();
    vi.restoreAllMocks();
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark") && on(".note")).toBe(true);
    stop();
  });

  test("runHero: 뒤로 가기로 돌아온 문서(html[data-back])는 타자 없이 최종 상태", async () => {
    document.documentElement.dataset.back = "";
    const ac = new AbortController();
    await runHero(document, ac.signal);
    expect($("#cmd").textContent).toBe("whoami");
    expect($("#name").textContent).toBe("정성원");
    expect(on(".mark")).toBe(true);
    expect(on(".note")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    delete document.documentElement.dataset.back;
  });

  test("mountPage: 상세 페이지의 [data-count]를 관찰한다", () => {
    document.body.innerHTML += '<span data-count="1,492">1,492</span>';
    const stop = mountPage();
    const observed = FakeIO.instances.flatMap((io) => [...io.observed]);
    expect(observed).toContain($("[data-count]"));
    stop();
  });

  test("mountPage: 확대 보기를 붙이고, 해제(before-swap)하면 열린 창을 닫는다", () => {
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    const orig = { showModal: proto.showModal, close: proto.close };
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    proto.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
    document.body.innerHTML += `
      <button type="button" class="photo-zoom" data-full="/big.webp"><img src="/s.webp" alt="사진" /></button>
      <dialog id="lightbox"><img alt="" /><button type="button" class="lightbox-close">닫기</button></dialog>`;
    try {
      const stop = mountPage();
      $(".photo-zoom").click();
      expect($("#lightbox").hasAttribute("open")).toBe(true);
      stop();
      expect($("#lightbox").hasAttribute("open")).toBe(false);
    } finally {
      Object.assign(proto, orig);
    }
  });

  describe("mountPage 실패 처리 (M6)", () => {
    test("중간에 예외가 나면 이미 붙인 것들을 떼고 예외를 다시 던진다", () => {
      let n = 0;
      document.body.insertAdjacentHTML("beforeend", `<a data-toc="s1">s1</a>`); // initToc가 두 번째 IO를 만든다
      vi.stubGlobal(
        "IntersectionObserver",
        class extends FakeIO {
          constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
            if (n++ >= 1) throw new Error("boom");
            super(cb, opts);
          }
        },
      );
      expect(() => mountPage()).toThrow("boom");
      expect(n).toBeGreaterThan(1); // 첫 IO 이후에 실패했다
      const b = $("[data-motion-toggle]");
      b.click(); // 떼지 않았다면 aria-pressed가 바뀐다
      expect(b.getAttribute("aria-pressed")).toBe("false");
    });
  });

  describe("setup", () => {
    let teardown = () => {};
    afterEach(() => teardown());

    test("DOM이 준비돼 있으면 즉시 붙이고 motionReady 표시, 첫 page-load는 건너뜀", () => {
      teardown = setup();
      expect(setup()).toBeTypeOf("function"); // 두 번째 호출은 아무것도 안 함
      expect(document.documentElement.dataset.motionReady).toBe("1");
      document.dispatchEvent(new Event("astro:page-load"));
      document.dispatchEvent(new Event("astro:page-load"));
      const b = $("[data-motion-toggle]");
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("true");
    });

    test("before-swap에 떼고, after-swap에 data-motion 재적용, 다음 page-load에 다시 붙임", () => {
      teardown = setup();
      const b = $("[data-motion-toggle]");
      b.click();
      document.dispatchEvent(new Event("astro:before-swap"));
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("true");

      // ClientRouter가 <html> 속성을 갈아끼운 상황
      delete document.documentElement.dataset.motion;
      delete document.documentElement.dataset.motionReady;
      document.dispatchEvent(new Event("astro:after-swap"));
      expect(document.documentElement.dataset.motion).toBe("off");

      document.dispatchEvent(new Event("astro:page-load"));
      expect(document.documentElement.dataset.motionReady).toBe("1");
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("false");
    });

    test("뒤로 가기 전환이면 html[data-back], swap 뒤에도 유지, 앞으로 가면 지운다", () => {
      teardown = setup();
      const html = document.documentElement;
      const prep = (direction: string) =>
        document.dispatchEvent(Object.assign(new Event("astro:before-preparation"), { direction }));
      prep("back");
      expect(html.hasAttribute("data-back")).toBe(true);
      html.removeAttribute("data-back"); // ClientRouter가 <html> 속성을 갈아끼운 상황
      document.dispatchEvent(new Event("astro:after-swap"));
      expect(html.hasAttribute("data-back")).toBe(true);
      expect(html.hasAttribute("data-nav")).toBe(true);
      prep("forward");
      expect(html.hasAttribute("data-back")).toBe(false);
      document.dispatchEvent(new Event("astro:after-swap"));
      expect(html.hasAttribute("data-back")).toBe(false);
    });

    test("문서가 아직 loading이면 DOMContentLoaded에 붙인다", () => {
      const rs = vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
      teardown = setup();
      expect(document.documentElement.dataset.motionReady).toBeUndefined();
      rs.mockRestore();
      document.dispatchEvent(new Event("DOMContentLoaded"));
      expect(document.documentElement.dataset.motionReady).toBe("1");
    });

    test("붙이다 예외가 나면 motionReady 없이 data-motion=off", () => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor() {
            throw new Error("boom");
          }
        },
      );
      teardown = setup();
      expect(document.documentElement.dataset.motionReady).toBeUndefined();
      expect(document.documentElement.dataset.motion).toBe("off");
    });

    test("붙이다 예외가 나면 data-failsafe를 달고 닫힌 본문의 inert도 푼다 (I1)", () => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor() {
            throw new Error("boom");
          }
        },
      );
      $(".fold-body").inert = true;
      teardown = setup();
      expect(document.documentElement.hasAttribute("data-failsafe")).toBe(true);
      expect($(".fold-body").inert).toBe(false);
    });
  });
});
