import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { initFilter } from "../../src/lib/filter";
import { initDock } from "../../src/lib/dock";
import { HEADING_LABELS, labelHeadings } from "../../src/lib/headings";
import { splitAfterHeadings } from "../../src/lib/sections";
import { FakeIO, stubIO } from "./helpers";

const $ = (s: string) => document.querySelector<HTMLElement>(s)!;

describe("filter", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button data-filter="all" aria-pressed="true">전체</button>
      <button data-filter="ai" aria-pressed="false">AI</button>
      <button data-filter="security" aria-pressed="false">보안</button>
      <div data-apps>
        <a id="a" data-cat="ai">a</a>
        <a id="b" data-cat="security">b</a>
        <a id="c" data-cat="ai security">c</a>
      </div>`;
  });

  test("고른 분야가 아닌 아이콘만 흐리게, 버튼 aria-pressed 갱신", () => {
    const stop = initFilter();
    $('[data-filter="ai"]').click();
    expect($('[data-filter="ai"]').getAttribute("aria-pressed")).toBe("true");
    expect($('[data-filter="all"]').getAttribute("aria-pressed")).toBe("false");
    expect(["a", "b", "c"].map((id) => $(`#${id}`).classList.contains("is-dim"))).toEqual([false, true, false]);
    $('[data-filter="security"]').click();
    expect(["a", "b", "c"].map((id) => $(`#${id}`).classList.contains("is-dim"))).toEqual([true, false, false]);
    $('[data-filter="all"]').click();
    expect(document.querySelectorAll(".is-dim")).toHaveLength(0);
    stop();
    $('[data-filter="ai"]').click();
    expect($('[data-filter="ai"]').getAttribute("aria-pressed")).toBe("false");
  });

  test("버튼이 없으면 아무것도 안 함", () => {
    document.body.innerHTML = "<p>x</p>";
    expect(initFilter()).toBeTypeOf("function");
  });
});

describe("dock", () => {
  const html = document.documentElement;
  afterEach(() => {
    vi.unstubAllGlobals();
    delete html.dataset.dock;
  });

  test("히어로가 보이면 숨기고, 지나가면 보인다", () => {
    stubIO();
    document.body.innerHTML = '<section class="hero"></section><nav class="dock"></nav>';
    const stop = initDock();
    const io = FakeIO.instances[0];
    io.trigger([$(".hero")], false);
    expect(html.hasAttribute("data-dock")).toBe(true);
    io.trigger([$(".hero")], true);
    expect(html.hasAttribute("data-dock")).toBe(false);
    io.trigger([$(".hero")], false);
    stop();
    expect(html.hasAttribute("data-dock")).toBe(false);
    expect(io.disconnect).toHaveBeenCalled();
  });

  test("히어로가 없는 페이지면 바로 보인다", () => {
    stubIO();
    document.body.innerHTML = '<nav class="dock"></nav>';
    const stop = initDock();
    expect(html.hasAttribute("data-dock")).toBe(true);
    stop();
    expect(html.hasAttribute("data-dock")).toBe(false);
  });

  test("독이 없으면 아무것도 안 함", () => {
    document.body.innerHTML = '<section class="hero"></section>';
    initDock()();
    expect(html.hasAttribute("data-dock")).toBe(false);
  });
});

describe("headings", () => {
  test("알려진 h2에 한국어 이름을 붙이고, 모르는 것은 그대로", () => {
    const src = '<h2 id="why">WHY</h2><p>a</p><h2 id="other">X</h2><h2>no id</h2>';
    expect(labelHeadings(src)).toBe(
      `<h2 id="why"><span class="h-ko">${HEADING_LABELS.why}</span> <span class="h-en">WHY</span></h2><p>a</p><h2 id="other">X</h2><h2>no id</h2>`,
    );
  });

  test("이름을 붙여도 splitAfterHeadings로 자를 수 있다", () => {
    const html = labelHeadings('<h2 id="structure">STRUCTURE</h2><p>s</p><h2 id="result">RESULT</h2><p>r</p>');
    const parts = splitAfterHeadings(html, ["structure", "result"]);
    expect(parts).toHaveLength(3);
    expect(parts[0]).toContain("구조");
    expect(parts[1]).toBe('<p>s</p><h2 id="result"><span class="h-ko">근거</span> <span class="h-en">RESULT</span></h2>');
    expect(parts[2]).toBe("<p>r</p>");
  });
});
