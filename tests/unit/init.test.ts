import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mountPage, runHero, setup } from "../../src/lib/init";
import { setMotionOff } from "../../src/lib/motion-pref";
import { FakeIO, resetMotionDom, stubIO, stubReducedMotion } from "./helpers";

const PAGE = `
  <section class="hero" data-sequence>
    <h1><span class="hl-line" data-reveal>막히면</span><span class="hl-line" data-reveal><span class="mark" data-reveal>반드시</span></span></h1>
    <p><span id="typed">AI·보안</span><span class="caret"></span></p>
    <div class="cta" data-reveal>cta</div>
  </section>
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

  test("runHero: 헤드라인 줄 → 강조 → 주석 타자 → CTA 순서", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    // 대기 중에는 HTML의 완성 텍스트 그대로, 아직 아무것도 켜지지 않음
    expect($("#typed").textContent).toBe("AI·보안");
    expect(on(".hl-line")).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(on(".hl-line")).toBe(true);
    expect(on(".mark")).toBe(false);
    await vi.advanceTimersByTimeAsync(440);
    expect(on(".mark")).toBe(true);
    expect(on(".cta")).toBe(false);
    await vi.advanceTimersByTimeAsync(470); // 대기 250 뒤 타자 시작
    expect($("#typed").dataset.state).toBe("typing");
    expect($("#typed").textContent!.length).toBeLessThan("AI·보안".length);
    await vi.runAllTimersAsync();
    await p;
    expect(on(".cta")).toBe(true);
    expect($("#typed").dataset.state).toBe("done");
    // 끝나면 글자별 <span>을 걷어 낸다
    expect($("#typed").children).toHaveLength(0);
    expect($("#typed").textContent).toBe("AI·보안");
  });

  test("runHero: motion off면 즉시 최종 상태", async () => {
    setMotionOff(true);
    await runHero(document, new AbortController().signal);
    expect($("#typed").textContent).toBe("AI·보안");
    expect($("#typed").dataset.state).toBe("done");
    expect(on(".hl-line") && on(".mark") && on(".cta")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  test("runHero: 도중 abort → 즉시 최종 상태", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    await vi.advanceTimersByTimeAsync(1000); // 타자 도중
    ac.abort();
    await p;
    expect($("#typed").textContent).toBe("AI·보안");
    expect(on(".hl-line") && on(".mark") && on(".cta")).toBe(true);
  });

  test("runHero: 대기 중 abort → 최종 상태", async () => {
    const ac = new AbortController();
    const p = runHero(document, ac.signal);
    await vi.advanceTimersByTimeAsync(100);
    ac.abort();
    await p;
    expect($("#typed").textContent).toBe("AI·보안");
    expect(on(".cta")).toBe(true);
  });

  test("runHero: #typed가 없으면 아무것도 안 함", async () => {
    document.body.innerHTML = "<p>detail</p>";
    await runHero(document, new AbortController().signal);
    expect(document.body.innerHTML).toBe("<p>detail</p>");
  });

  test("mountPage: 움직임을 끄면 타자 중단 + 최종 상태", async () => {
    const stop = mountPage();
    await vi.advanceTimersByTimeAsync(1000);
    $("[data-motion-toggle]").click();
    expect($("#typed").textContent).toBe("AI·보안");
    expect(on(".mark") && on(".cta")).toBe(true);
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

  test("mountPage: runHero가 예외를 던져도 최종 상태", async () => {
    const stop = mountPage();
    // 타자 도중 대상 요소를 망가뜨려 예외를 유도
    await vi.advanceTimersByTimeAsync(900);
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("boom");
    });
    await vi.runAllTimersAsync();
    vi.restoreAllMocks();
    expect($("#typed").textContent).toBe("AI·보안");
    expect(on(".mark") && on(".cta")).toBe(true);
    stop();
  });

  test("mountPage: 상세 페이지의 [data-count]를 관찰한다", () => {
    document.body.innerHTML += '<span data-count="1,492">1,492</span>';
    const stop = mountPage();
    const observed = FakeIO.instances.flatMap((io) => [...io.observed]);
    expect(observed).toContain($("[data-count]"));
    stop();
  });

  test("mountPage: 확대 보기를 붙이고, 해제하면 열린 창을 닫는다", () => {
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

    test("DOM이 준비돼 있으면 즉시 붙이고 motionReady 표시, 두 번째 호출은 무시", () => {
      teardown = setup();
      expect(setup()).toBeTypeOf("function");
      expect(document.documentElement.dataset.motionReady).toBe("1");
      const b = $("[data-motion-toggle]");
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("true");
    });

    test("해제하면 리스너를 뗀다", () => {
      teardown = setup();
      teardown();
      teardown = () => {};
      const b = $("[data-motion-toggle]");
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("false");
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
