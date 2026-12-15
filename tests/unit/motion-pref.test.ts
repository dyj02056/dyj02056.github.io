import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { isMotionOff, onMotionToggle, setMotionOff, applyMotion, MOTION_EVENT } from "../../src/lib/motion-pref";
import { resetMotionDom, stubReducedMotion } from "./helpers";

describe("motion-pref", () => {
  beforeEach(() => {
    resetMotionDom();
    stubReducedMotion(false);
  });
  afterEach(() => vi.unstubAllGlobals());

  test("기본은 켜짐", () => {
    expect(isMotionOff()).toBe(false);
  });

  test("setMotionOff(true) → localStorage·data-motion·isMotionOff", () => {
    setMotionOff(true);
    expect(isMotionOff()).toBe(true);
    expect(localStorage.motion).toBe("off");
    expect(document.documentElement.dataset.motion).toBe("off");
  });

  test("setMotionOff(false)면 다시 켜짐", () => {
    setMotionOff(true);
    setMotionOff(false);
    expect(isMotionOff()).toBe(false);
    expect(localStorage.getItem("motion")).toBeNull();
    expect(document.documentElement.dataset.motion).toBe("on");
  });

  test("reduced-motion이면 꺼짐, 토글로 켤 수 없음", () => {
    stubReducedMotion(true);
    expect(isMotionOff()).toBe(true);
    setMotionOff(false);
    expect(document.documentElement.dataset.motion).toBe("off");
  });

  test("상태가 바뀌면 문서에 이벤트", () => {
    const seen: boolean[] = [];
    const h = (e: Event) => seen.push((e as CustomEvent<{ off: boolean }>).detail.off);
    document.addEventListener(MOTION_EVENT, h);
    setMotionOff(true);
    setMotionOff(false);
    document.removeEventListener(MOTION_EVENT, h);
    expect(seen).toEqual([true, false]);
  });

  test("applyMotion은 저장된 값으로 data-motion을 다시 붙인다", () => {
    localStorage.setItem("motion", "off");
    applyMotion();
    expect(document.documentElement.dataset.motion).toBe("off");
    localStorage.clear();
    applyMotion();
    expect(document.documentElement.dataset.motion).toBe("on");
  });

  test("localStorage가 막혀 있어도 죽지 않는다", () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(isMotionOff()).toBe(false);
    expect(() => setMotionOff(true)).not.toThrow();
    expect(document.documentElement.dataset.motion).toBe("off");
    get.mockRestore();
    set.mockRestore();
  });

  describe("onMotionToggle", () => {
    function button() {
      document.body.innerHTML = `<button type="button" aria-pressed="false" data-motion-toggle>움직임 끄기</button>`;
      return document.querySelector("button")!;
    }

    test("클릭할 때마다 aria-pressed 반전 + 상태 저장", () => {
      const b = button();
      const off = onMotionToggle(b);
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("true");
      expect(isMotionOff()).toBe(true);
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("false");
      expect(isMotionOff()).toBe(false);
      off();
    });

    test("init 때 저장된 상태를 반영", () => {
      localStorage.setItem("motion", "off");
      const b = button();
      onMotionToggle(b)();
      expect(b.getAttribute("aria-pressed")).toBe("true");
    });

    test("fail-safe로 data-motion이 off가 됐어도 저장된 설정이 없으면 눌림 아님, 첫 클릭이 '끄기' (M4)", () => {
      document.documentElement.dataset.motion = "off";
      const b = button();
      const off = onMotionToggle(b);
      expect(b.getAttribute("aria-pressed")).toBe("false");
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("true");
      expect(localStorage.getItem("motion")).toBe("off");
      off();
    });

    test("해제 함수 뒤에는 클릭해도 반응 없음", () => {
      const b = button();
      onMotionToggle(b)();
      b.click();
      expect(b.getAttribute("aria-pressed")).toBe("false");
    });

    test("reduced-motion이면 눌린 채로 비활성", () => {
      stubReducedMotion(true);
      const b = button();
      onMotionToggle(b)();
      expect(b.getAttribute("aria-pressed")).toBe("true");
      expect(b.disabled).toBe(true);
    });
  });
});
