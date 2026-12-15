import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { initFolds } from "../../src/lib/fold";
import { resetMotionDom } from "./helpers";

function fold(id: string, open = false, inner = "") {
  return `<section class="fold${open ? " is-open" : ""}" data-fold id="${id}">
    <button type="button" class="fold-toggle" aria-expanded="${open}" aria-controls="${id}-body">x</button>
    <div id="${id}-body" class="fold-body"><div class="flap">
      <p class="line">1</p><p class="line">2</p><p class="line">3</p>${inner}
    </div></div></section>`;
}

describe("initFolds", () => {
  let stop = () => {};
  beforeEach(() => {
    resetMotionDom();
    document.body.innerHTML = fold("s1", false, fold("q1")) + fold("s2", true);
    stop = initFolds();
  });
  afterEach(() => stop());

  const sec = (id: string) => document.getElementById(id)!;
  const btn = (id: string) => sec(id).querySelector<HTMLButtonElement>(":scope > .fold-toggle")!;
  const body = (id: string) => document.getElementById(`${id}-body`)!;

  test("닫힌 본문에만 inert", () => {
    expect(body("s1").inert).toBe(true);
    expect(body("q1").inert).toBe(true);
    expect(body("s2").inert).toBe(false);
  });

  test("클릭 → 열림, 다시 클릭 → 원복", () => {
    btn("s1").click();
    expect(btn("s1").getAttribute("aria-expanded")).toBe("true");
    expect(body("s1").inert).toBe(false);
    expect(sec("s1").classList.contains("is-open")).toBe(true);
    // 하위 fold는 그대로
    expect(sec("q1").classList.contains("is-open")).toBe(false);
    btn("s1").click();
    expect(btn("s1").getAttribute("aria-expanded")).toBe("false");
    expect(body("s1").inert).toBe(true);
    expect(sec("s1").classList.contains("is-open")).toBe(false);
  });

  test("열 때 직계 .line에 --i 순번", () => {
    btn("s1").click();
    const lines = [...body("s1").querySelectorAll<HTMLElement>(":scope > .flap > .line")];
    expect(lines.map((l) => l.style.getPropertyValue("--i"))).toEqual(["0", "1", "2"]);
  });

  test("버튼 기본 동작으로 오는 click 이벤트(키보드 활성화 경로)에도 동일", () => {
    const b = btn("s1");
    b.focus();
    // jsdom은 Enter/Space → click 변환을 하지 않는다. 실제 키 입력은 e2e(motion.spec.ts)가 확인한다.
    b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(b.getAttribute("aria-expanded")).toBe("true");
  });

  test("해제 후에는 클릭해도 그대로", () => {
    stop();
    btn("s1").click();
    expect(btn("s1").getAttribute("aria-expanded")).toBe("false");
  });

  test("버튼이나 본문이 없는 fold는 건너뜀", () => {
    stop();
    document.body.innerHTML = `<section data-fold></section>`;
    expect(() => (stop = initFolds())).not.toThrow();
  });
});
