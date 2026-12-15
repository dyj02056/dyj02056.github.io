import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { initToc } from "../../src/lib/toc";
import { FakeIO, resetMotionDom, stubIO } from "./helpers";

describe("initToc", () => {
  beforeEach(() => {
    resetMotionDom();
    stubIO();
    document.body.innerHTML = `
      <nav><a data-toc="a" href="#a">01</a><a data-toc="b" href="#b">02</a><a data-toc="zz" href="#zz">03</a></nav>
      <section id="a"></section><section id="b"></section>`;
  });
  afterEach(() => vi.unstubAllGlobals());

  const cur = () => [...document.querySelectorAll("a[aria-current='true']")].map((a) => a.getAttribute("data-toc"));

  test("보이는 섹션의 링크만 aria-current", () => {
    const stop = initToc();
    const io = FakeIO.instances[0];
    expect(io.observed.size).toBe(2);
    io.trigger([document.getElementById("a")!]);
    expect(cur()).toEqual(["a"]);
    io.trigger([document.getElementById("b")!]);
    expect(cur()).toEqual(["b"]);
    io.trigger([document.getElementById("a")!], false);
    expect(cur()).toEqual(["b"]);
    stop();
    expect(io.disconnect).toHaveBeenCalled();
  });

  test("대상이 없으면 아무것도 안 함", () => {
    document.body.innerHTML = "";
    initToc()();
    expect(FakeIO.instances).toHaveLength(0);
  });
});
