import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { countUp, initCountUp } from "../../src/lib/countup";
import { setMotionOff } from "../../src/lib/motion-pref";
import { FakeIO, resetMotionDom, stubIO, stubReducedMotion } from "./helpers";

/** 가짜 시계와 raf: step(ms)로 시간을 옮기고 대기 중인 프레임을 하나 돌린다. */
function fakeClock() {
  let t = 0;
  let queue: FrameRequestCallback[] = [];
  return {
    now: () => t,
    raf: (cb: FrameRequestCallback) => {
      queue.push(cb);
      return queue.length;
    },
    step(ms: number) {
      t += ms;
      const q = queue;
      queue = [];
      q.forEach((cb) => cb(t));
    },
    pending: () => queue.length,
  };
}

const make = (count: string) => {
  const el = document.createElement("span");
  el.dataset.count = count;
  el.textContent = count;
  document.body.appendChild(el);
  return el;
};

describe("countUp", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    document.documentElement.dataset.motion = "on";
  });
  afterEach(() => vi.unstubAllGlobals());

  test('"1,492개 통과": 0에서 시작, 중간은 쉼표 포맷, 끝은 원문 그대로', () => {
    const c = fakeClock();
    const el = make("1,492개 통과");
    countUp(el, { duration: 1000, now: c.now, raf: c.raf });
    expect(el.textContent).toBe("0개 통과");
    c.step(500);
    const mid = el.textContent!;
    expect(mid).toMatch(/^\d{1,3}(,\d{3})*개 통과$/);
    const n = Number(mid.replace(/[^\d]/g, ""));
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(1492);
    expect(mid).toContain(","); // 1,000을 넘은 중간값(ease-out)은 쉼표가 붙는다
    c.step(600);
    expect(el.textContent).toBe("1,492개 통과");
    expect(c.pending()).toBe(0);
  });

  test('"1,492": 끝나면 textContent === "1,492"', () => {
    const c = fakeClock();
    const el = make("1,492");
    countUp(el, { duration: 800, now: c.now, raf: c.raf });
    c.step(400);
    expect(Number(el.textContent!.replace(/,/g, ""))).toBeLessThan(1492);
    c.step(400);
    expect(el.textContent).toBe("1,492");
  });

  test('"2.7초": 소수 한 자리 유지, 끝값 "2.7초"', () => {
    const c = fakeClock();
    const el = make("2.7초");
    countUp(el, { duration: 1000, now: c.now, raf: c.raf });
    expect(el.textContent).toBe("0.0초");
    c.step(300);
    expect(el.textContent).toMatch(/^[0-2]\.\d초$/);
    c.step(700);
    expect(el.textContent).toBe("2.7초");
  });

  test("앞뒤 문자 보존: 13.4%", () => {
    const c = fakeClock();
    const el = make("13.4% 감소");
    countUp(el, { duration: 100, now: c.now, raf: c.raf });
    expect(el.textContent).toBe("0.0% 감소");
    c.step(100);
    expect(el.textContent).toBe("13.4% 감소");
  });

  test("13.4% → 6.1%처럼 숫자가 둘이면 세지 않는다 (M5)", () => {
    const c = fakeClock();
    const el = make("13.4% → 6.1%");
    countUp(el, { duration: 100, now: c.now, raf: c.raf });
    expect(el.textContent).toBe("13.4% → 6.1%");
    expect(c.pending()).toBe(0);
  });

  test("숫자가 없으면 원문 그대로, 프레임 없음", () => {
    const c = fakeClock();
    const el = make("widget.js 한 줄");
    countUp(el, { now: c.now, raf: c.raf });
    expect(el.textContent).toBe("widget.js 한 줄");
    expect(c.pending()).toBe(0);
  });

  test("motion off면 즉시 최종값", () => {
    localStorage.setItem("motion", "off");
    const c = fakeClock();
    const el = make("1,492");
    el.textContent = "";
    countUp(el, { now: c.now, raf: c.raf });
    expect(el.textContent).toBe("1,492");
    expect(c.pending()).toBe(0);
  });

  test("도중에 움직임을 끄면 다음 프레임에 최종값", () => {
    const c = fakeClock();
    const el = make("940");
    countUp(el, { duration: 1000, now: c.now, raf: c.raf });
    c.step(100);
    setMotionOff(true);
    c.step(16);
    expect(el.textContent).toBe("940");
    expect(c.pending()).toBe(0);
  });

  test("기본 now/raf로도 끝난다", async () => {
    const el = make("12");
    countUp(el, { duration: 30 });
    await vi.waitFor(() => expect(el.textContent).toBe("12"), { timeout: 1000 });
  });
});

describe("initCountUp", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    stubIO();
    document.documentElement.dataset.motion = "on";
  });
  afterEach(() => vi.unstubAllGlobals());

  test("[data-count]를 관찰하고, 화면에 들어오면 0부터 센다(한 번만)", () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    const a = make("1,492");
    make("25");
    const stop = initCountUp(document);
    const io = FakeIO.instances[0];
    expect(io.observed.size).toBe(2);
    io.trigger([a]);
    expect(a.textContent).toBe("0");
    expect(io.observed.has(a)).toBe(false);
    io.trigger([a], false);
    stop();
    expect(io.disconnect).toHaveBeenCalled();
  });

  test("motion off면 관찰하지 않고 텍스트는 HTML의 최종값 그대로", () => {
    localStorage.setItem("motion", "off");
    const a = make("1,492");
    const stop = initCountUp(document);
    expect(FakeIO.instances).toHaveLength(0);
    expect(a.textContent).toBe("1,492");
    stop();
  });

  test("대상이 없으면 관찰자를 만들지 않는다", () => {
    initCountUp(document)();
    expect(FakeIO.instances).toHaveLength(0);
  });
});

describe("countUp 숫자가 여럿인 값 (M5)", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
  });
  afterEach(() => vi.unstubAllGlobals());
  test("숫자가 둘 이상이면 세지 않고 최종 텍스트 그대로", () => {
    const el = make("v0.1.0 → v0.18.0");
    const c = fakeClock();
    countUp(el, { now: c.now, raf: c.raf });
    expect(el.textContent).toBe("v0.1.0 → v0.18.0");
    expect(c.pending()).toBe(0);
  });
});
