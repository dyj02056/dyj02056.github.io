import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { initReveal } from "../../src/lib/reveal";
import { setMotionOff } from "../../src/lib/motion-pref";
import { FakeIO, resetMotionDom, stubIO, stubReducedMotion } from "./helpers";

function setup() {
  document.body.innerHTML = `
    <div data-sequence><span class="mark" data-reveal id="h"></span></div>
    <p data-reveal id="a"></p><p data-reveal id="b"></p><p data-reveal id="c"></p>`;
  return ["a", "b", "c"].map((id) => document.getElementById(id)!);
}
const on = (el: Element) => el.classList.contains("is-on");

describe("initReveal", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    stubIO();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("threshold 0.3으로 관찰, data-sequence 안은 제외", () => {
    setup();
    const stop = initReveal();
    const io = FakeIO.instances[0];
    expect(io.opts?.threshold).toBe(0.3);
    expect([...io.observed].map((e) => e.id)).toEqual(["a", "b", "c"]);
    stop();
  });

  test("교차하면 같은 배치에서 90ms 간격으로 .is-on", () => {
    const [a, b, c] = setup();
    const stop = initReveal();
    FakeIO.instances[0].trigger([a, b]);
    expect(on(a)).toBe(true);
    expect(on(b)).toBe(false);
    vi.advanceTimersByTime(90);
    expect(on(b)).toBe(true);
    expect(on(c)).toBe(false);
    expect(FakeIO.instances[0].observed.has(a)).toBe(false);
    stop();
  });

  test("교차하지 않은 항목은 그대로", () => {
    const [a] = setup();
    const stop = initReveal();
    FakeIO.instances[0].trigger([a], false);
    vi.runAllTimers();
    expect(on(a)).toBe(false);
    stop();
  });

  test("motion off면 init 직후 전부 .is-on (시퀀스 안 포함)", () => {
    setMotionOff(true);
    const els = setup();
    initReveal()();
    for (const el of els) expect(on(el)).toBe(true);
    expect(on(document.getElementById("h")!)).toBe(true);
    expect(FakeIO.instances).toHaveLength(0);
  });

  test("IntersectionObserver가 없으면 전부 .is-on", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const els = setup();
    initReveal()();
    for (const el of els) expect(on(el)).toBe(true);
  });

  test("도중에 움직임을 끄면 남은 항목도 즉시 .is-on", () => {
    const [a, b, c] = setup();
    const stop = initReveal();
    setMotionOff(true);
    for (const el of [a, b, c]) expect(on(el)).toBe(true);
    stop();
  });

  test("해제 함수가 disconnect를 호출하고 대기 중 타이머를 취소", () => {
    const [a, b] = setup();
    const stop = initReveal();
    FakeIO.instances[0].trigger([a, b]);
    stop();
    expect(FakeIO.instances[0].disconnect).toHaveBeenCalled();
    vi.runAllTimers();
    expect(on(b)).toBe(false);
  });
});
