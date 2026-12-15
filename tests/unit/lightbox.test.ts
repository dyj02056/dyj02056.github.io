import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { initLightbox } from "../../src/lib/lightbox";

const PAGE = `
  <figure class="photo">
    <button type="button" class="photo-zoom" id="z1" data-full="/_astro/big-1.webp" aria-label="첫 화면 크게 보기">
      <picture><img src="/_astro/small-1.webp" alt="첫 화면" /></picture>
    </button>
  </figure>
  <button type="button" class="photo-zoom" id="z2" data-full="/_astro/big-2.webp" aria-label="둘째 크게 보기">
    <img src="/_astro/small-2.webp" alt="둘째 화면" />
  </button>
  <dialog id="lightbox">
    <img class="lightbox-img" alt="" />
    <button type="button" class="lightbox-close">닫기</button>
  </dialog>`;

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const dialog = () => $<HTMLDialogElement>("#lightbox");

/** jsdom에는 showModal/close가 없거나 불완전하다. open 속성과 close 이벤트만 흉내 낸다. */
function stubDialog() {
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: showModal, configurable: true, writable: true });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { value: close, configurable: true, writable: true });
  return { showModal, close };
}

describe("initLightbox", () => {
  let stubs: ReturnType<typeof stubDialog>;
  beforeEach(() => {
    document.body.innerHTML = PAGE;
    stubs = stubDialog();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  test("사진 버튼 클릭 → showModal, img src=data-full·alt=원래 사진 alt, 닫기 버튼에 포커스", () => {
    const stop = initLightbox();
    $("#z1").click();
    expect(stubs.showModal).toHaveBeenCalledTimes(1);
    expect(dialog().hasAttribute("open")).toBe(true);
    expect($<HTMLImageElement>(".lightbox-img").getAttribute("src")).toBe("/_astro/big-1.webp");
    expect($<HTMLImageElement>(".lightbox-img").alt).toBe("첫 화면");
    expect(document.activeElement).toBe($(".lightbox-close"));
    stop();
  });

  test("버튼 안의 그림을 눌러도(이벤트 위임) 열린다", () => {
    const stop = initLightbox();
    $("#z2 img").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(dialog().hasAttribute("open")).toBe(true);
    expect($<HTMLImageElement>(".lightbox-img").getAttribute("src")).toBe("/_astro/big-2.webp");
    expect($<HTMLImageElement>(".lightbox-img").alt).toBe("둘째 화면");
    stop();
  });

  test("닫기 버튼 → close, 누른 사진 버튼으로 포커스 복귀", () => {
    const stop = initLightbox();
    $("#z2").focus();
    $("#z2").click();
    $(".lightbox-close").click();
    expect(stubs.close).toHaveBeenCalled();
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe($("#z2"));
    stop();
  });

  test("배경(dialog 자신) 클릭 → 닫힘, 안의 그림 클릭은 닫지 않음", () => {
    const stop = initLightbox();
    $("#z1").click();
    $(".lightbox-img").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(dialog().hasAttribute("open")).toBe(true);
    dialog().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe($("#z1"));
    stop();
  });

  test("Esc(브라우저 기본 close)로 닫혀도 close 이벤트에서 포커스 복귀", () => {
    const stop = initLightbox();
    $("#z1").click();
    dialog().close(); // Esc → cancel → close 와 같은 결과
    expect(document.activeElement).toBe($("#z1"));
    stop();
  });

  test("해제하면 열린 창을 닫고, 이후 클릭에 반응하지 않는다", () => {
    const stop = initLightbox();
    $("#z1").click();
    stop();
    expect(dialog().hasAttribute("open")).toBe(false);
    $("#z1").click();
    expect(stubs.showModal).toHaveBeenCalledTimes(1);
  });

  test("열 때 dialog 접근 이름=사진 alt, 닫으면 img src를 비우고 스크롤 잠금 해제", () => {
    const stop = initLightbox();
    $("#z1").click();
    expect(dialog().getAttribute("aria-label")).toBe("첫 화면");
    expect(document.documentElement.style.overflow).toBe("hidden");
    dialog().close();
    expect($<HTMLImageElement>(".lightbox-img").hasAttribute("src")).toBe(false);
    expect($<HTMLImageElement>(".lightbox-img").alt).not.toBe("");
    expect(document.documentElement.style.overflow).toBe("");
    stop();
  });

  test("사진 alt가 비어 있어도 img alt는 비지 않는다", () => {
    $("#z2 img").setAttribute("alt", "");
    const stop = initLightbox();
    $("#z2").click();
    expect($<HTMLImageElement>(".lightbox-img").alt).not.toBe("");
    stop();
  });

  test("열린 채 해제해도 스크롤 잠금이 풀린다", () => {
    const stop = initLightbox();
    $("#z1").click();
    stop();
    expect(document.documentElement.style.overflow).toBe("");
  });

  test("원래 html overflow 값을 저장했다가 닫을 때 복원한다 (M7)", () => {
    document.documentElement.style.overflow = "scroll";
    const stop = initLightbox();
    $("#z1").click();
    expect(document.documentElement.style.overflow).toBe("hidden");
    dialog().close();
    expect(document.documentElement.style.overflow).toBe("scroll");
    $("#z1").click();
    stop();
    expect(document.documentElement.style.overflow).toBe("scroll");
    document.documentElement.style.overflow = "";
  });

  test("초기 img alt는 비어 있지 않다", () => {
    const stop = initLightbox();
    expect($<HTMLImageElement>(".lightbox-img").alt).not.toBe("");
    stop();
  });

  test("dialog가 없는 페이지에서는 아무것도 하지 않는다", () => {
    dialog().remove();
    const stop = initLightbox();
    expect(() => $("#z1").click()).not.toThrow();
    expect(stubs.showModal).not.toHaveBeenCalled();
    stop();
  });
});
