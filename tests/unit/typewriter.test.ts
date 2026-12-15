import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { typeText } from "../../src/lib/typewriter";
import { setMotionOff } from "../../src/lib/motion-pref";
import { resetMotionDom, stubReducedMotion } from "./helpers";

describe("typeText", () => {
  let el: HTMLElement;
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
    vi.useFakeTimers();
    document.body.innerHTML = `<span id="t">old</span>`;
    el = document.getElementById("t")!;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("rand=0, base 10 → 30ms 뒤 'abc', span.ink 3개", async () => {
    const p = typeText(el, "abc", { base: 10, rand: () => 0 });
    expect(el.textContent).toBe("a");
    await vi.advanceTimersByTimeAsync(30);
    await p;
    expect(el.textContent).toBe("abc");
    expect(el.querySelectorAll("span.ink")).toHaveLength(3);
  });

  test("공백은 base*1.5 더 기다리고 rand는 base*0.9 배", async () => {
    const p = typeText(el, "a b", { base: 10, rand: () => 1 });
    // a: 10+9 = 19ms
    await vi.advanceTimersByTimeAsync(18);
    expect(el.textContent).toBe("a");
    await vi.advanceTimersByTimeAsync(1);
    expect(el.textContent).toBe("a ");
    // 공백: 19 + 15 = 34ms
    await vi.advanceTimersByTimeAsync(33);
    expect(el.textContent).toBe("a ");
    await vi.advanceTimersByTimeAsync(1);
    expect(el.textContent).toBe("a b");
    await vi.runAllTimersAsync();
    await p;
  });

  test("base 기본값은 55ms", async () => {
    const p = typeText(el, "ab", { rand: () => 0 });
    await vi.advanceTimersByTimeAsync(54);
    expect(el.textContent).toBe("a");
    await vi.advanceTimersByTimeAsync(1);
    expect(el.textContent).toBe("ab");
    await vi.runAllTimersAsync();
    await p;
  });

  test("motion off → 즉시 전체 텍스트", async () => {
    setMotionOff(true);
    await typeText(el, "정성원");
    expect(el.textContent).toBe("정성원");
    expect(el.querySelectorAll(".ink")).toHaveLength(0);
  });

  test("signal.abort() → 중단하고 전체 텍스트", async () => {
    const ac = new AbortController();
    const p = typeText(el, "abcdef", { base: 10, rand: () => 0, signal: ac.signal });
    await vi.advanceTimersByTimeAsync(15);
    ac.abort();
    await p;
    expect(el.textContent).toBe("abcdef");
    const len = el.childNodes.length;
    await vi.runAllTimersAsync();
    expect(el.childNodes.length).toBe(len);
  });

  test("이미 abort된 signal → 바로 전체 텍스트", async () => {
    const ac = new AbortController();
    ac.abort();
    await typeText(el, "xyz", { signal: ac.signal });
    expect(el.textContent).toBe("xyz");
  });

  test("도중 예외 → reject, 텍스트는 완성 상태", async () => {
    const p = typeText(el, "abc", { base: 10, rand: () => 0 });
    const spy = vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("boom");
    });
    const r = expect(p).rejects.toThrow("boom");
    await vi.advanceTimersByTimeAsync(10);
    await r;
    spy.mockRestore();
    expect(el.textContent).toBe("abc");
  });
});
