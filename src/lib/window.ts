import { isMotionOff } from "./motion-pref";
import { initReveal } from "./reveal";
import { initCountUp } from "./countup";

/**
 * 바탕화면 아이콘 → 프로그램 창(메인 페이지의 <dialog id="app-window">).
 *
 * - [data-window-open="<slug>"] 링크를 누르면 /projects/<slug>/ 페이지의 [data-window-body]를 가져와 창 안에 넣는다.
 *   링크는 진짜 주소라서 JS가 없거나, 새 탭(⌘/Ctrl/Shift 클릭)이면 브라우저가 그 페이지로 간다.
 * - 창은 누른 아이콘 자리에서 커지며 열리고(FLIP), 닫으면 그 아이콘으로 줄어든다. 좁은 화면은 아래에서 올라오는 시트.
 * - 열면 주소가 /projects/<slug>/로 바뀌고(pushState), 뒤로 가기·닫기 점·Esc·바깥 클릭으로 닫는다.
 * - 창 안의 [data-window-next]는 창을 닫지 않고 내용만 다음 프로젝트로 바꾼다(replaceState).
 * - 움직임이 꺼져 있으면 크기 변화 없이 바로 열고 닫는다.
 */

type State = { win?: string } | null;
const OPEN_MS = 460;
const CLOSE_MS = 320;
const MOBILE = "(max-width: 640px)";

const cache = new Map<string, Promise<string>>();

/** 상세 페이지 HTML에서 창 내용만 꺼낸다. 같은 주소는 한 번만 가져온다(실패하면 다음에 다시 시도). */
export function loadBody(href: string, fetcher: typeof fetch = fetch): Promise<string> {
  let p = cache.get(href);
  if (!p) {
    p = fetcher(href)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((html) => {
        const body = new DOMParser().parseFromString(html, "text/html").querySelector("[data-window-body]");
        if (!body) throw new Error("no [data-window-body]");
        return body.innerHTML;
      });
    p.catch(() => cache.delete(href));
    cache.set(href, p);
  }
  return p;
}

/** 테스트용 */
export function clearWindowCache(): void {
  cache.clear();
}

const hrefOf = (slug: string) => `/projects/${slug}/`;
const isMobile = () => typeof matchMedia === "function" && matchMedia(MOBILE).matches;
const canAnimate = (el: Element) => !isMotionOff() && typeof (el as HTMLElement).animate === "function";

export function initWindows(root: ParentNode = document): () => void {
  const dialog = root.querySelector<HTMLDialogElement>("#app-window");
  const panel = dialog?.querySelector<HTMLElement>(".window-panel");
  const slot = dialog?.querySelector<HTMLElement>("[data-window-slot]");
  const titleEl = dialog?.querySelector<HTMLElement>(".win-title");
  if (!dialog || !panel || !slot || !titleEl) return () => {};

  const html = document.documentElement;
  const homeTitle = document.title;
  let current: string | null = null;
  let trigger: HTMLElement | null = null;
  let contentCleanup = () => {};
  let token = 0;
  let closing = false;
  let ignorePop = false;

  const iconFor = (slug: string) =>
    [...root.querySelectorAll<HTMLElement>(".app[data-window-open]")].find((a) => a.dataset.windowOpen === slug) ?? null;

  async function fill(slug: string, title: string) {
    const my = ++token;
    contentCleanup();
    contentCleanup = () => {};
    titleEl!.textContent = `${slug}.app`;
    dialog!.setAttribute("aria-label", title);
    slot!.innerHTML = '<p class="window-loading">창을 여는 중…</p>';
    slot!.scrollTop = 0;
    try {
      const body = await loadBody(hrefOf(slug));
      if (my !== token) return;
      slot!.innerHTML = body;
      slot!.scrollTop = 0;
      const offs = [initReveal(slot!), initCountUp(slot!)];
      contentCleanup = () => offs.forEach((f) => f());
      document.title = `${title} — 정성원 포트폴리오`;
    } catch {
      // 가져오지 못하면 그 페이지로 그냥 간다(창 대신 전체 페이지).
      if (my === token) location.assign(hrefOf(slug));
    }
  }

  function animateOpen(from: HTMLElement | null) {
    if (!canAnimate(panel!)) return;
    const to = panel!.getBoundingClientRect();
    const easing = "cubic-bezier(0.2, 0.9, 0.25, 1.04)";
    if (isMobile()) {
      panel!.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 380, easing });
      return;
    }
    const tile = from?.querySelector<HTMLElement>(".app-tile") ?? from;
    const r = tile?.getBoundingClientRect();
    if (!r || r.width === 0 || to.width === 0) {
      panel!.animate([{ transform: "scale(0.92)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing });
      return;
    }
    const dx = r.left + r.width / 2 - (to.left + to.width / 2);
    const dy = r.top + r.height / 2 - (to.top + to.height / 2);
    const s = Math.max(r.width / to.width, 0.05);
    panel!.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2 },
        { transform: "none", opacity: 1 },
      ],
      { duration: OPEN_MS, easing },
    );
  }

  function animateClose(): Promise<void> {
    if (!canAnimate(panel!)) return Promise.resolve();
    const from = panel!.getBoundingClientRect();
    const easing = "cubic-bezier(0.4, 0, 0.7, 0.2)";
    let frames: Keyframe[];
    if (isMobile()) {
      frames = [{ transform: getComputedStyle(panel!).transform === "none" ? "none" : getComputedStyle(panel!).transform }, { transform: "translateY(100%)" }];
    } else {
      const icon = current ? iconFor(current) : null;
      const r = icon?.querySelector<HTMLElement>(".app-tile")?.getBoundingClientRect();
      const onScreen = r && r.width > 0 && r.bottom > 0 && r.top < innerHeight;
      if (onScreen) {
        const dx = r.left + r.width / 2 - (from.left + from.width / 2);
        const dy = r.top + r.height / 2 - (from.top + from.height / 2);
        frames = [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(${Math.max(r.width / from.width, 0.05)})`, opacity: 0 },
        ];
      } else {
        frames = [{ transform: "none", opacity: 1 }, { transform: "scale(0.94)", opacity: 0 }];
      }
    }
    const a = panel!.animate(frames, { duration: CLOSE_MS, easing, fill: "forwards" });
    return a.finished.then(
      () => a.cancel(),
      () => {},
    );
  }

  function open(slug: string, from: HTMLElement | null, opts: { fromPop?: boolean } = {}) {
    if (closing) return;
    const wasOpen = dialog!.open;
    if (wasOpen && current === slug) return;
    const title = from?.dataset.title ?? iconFor(slug)?.dataset.title ?? slug;
    current = slug;
    if (!opts.fromPop) {
      if (wasOpen) history.replaceState({ win: slug }, "", hrefOf(slug));
      else history.pushState({ win: slug }, "", hrefOf(slug));
    }
    if (!wasOpen) {
      trigger = from;
      html.dataset.window = "";
      dialog!.showModal();
      animateOpen(from);
    } else {
      // 다음 프로젝트: 창은 그대로, 닫을 때 돌아갈 아이콘만 바꾼다
      trigger = iconFor(slug) ?? trigger;
    }
    void fill(slug, title);
  }

  async function finishClose() {
    if (!dialog!.open || closing) return;
    closing = true;
    try {
      await animateClose();
    } finally {
      if (dialog!.open) dialog!.close(); // → onClose에서 정리
      closing = false;
    }
  }

  /** 닫기 요청: 우리가 쌓은 기록이 있으면 뒤로 가기로(주소를 되돌림) 닫고, 없으면 바로 닫는다. */
  function requestClose() {
    if (!dialog!.open || closing) return;
    if ((history.state as State)?.win) history.back();
    else void finishClose();
  }

  const onClose = () => {
    token++;
    contentCleanup();
    contentCleanup = () => {};
    slot!.innerHTML = "";
    panel!.style.transform = "";
    delete html.dataset.window;
    document.title = homeTitle;
    current = null;
    // 브라우저가 Esc로 강제로 닫은 경우 등: 주소가 아직 창이면 되돌린다
    if ((history.state as State)?.win) {
      ignorePop = true;
      history.back();
    }
    trigger?.focus({ preventScroll: true });
    trigger = null;
  };

  const onPop = (e: PopStateEvent) => {
    if (ignorePop) {
      ignorePop = false;
      return;
    }
    const slug = (e.state as State)?.win;
    if (slug) open(slug, iconFor(slug), { fromPop: true });
    else void finishClose();
  };

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLElement>("[data-window-open],[data-window-next]");
    if (!a) return;
    const slug = a.dataset.windowOpen ?? a.dataset.windowNext;
    if (!slug) return;
    // 창 밖(주소로 연 상세 페이지)의 '다음 프로젝트'는 평범한 링크로 둔다
    if (a.dataset.windowNext && !dialog.open) return;
    e.preventDefault();
    if (a.dataset.windowNext) open(slug, null);
    else open(slug, a);
  };

  const onPrefetch = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.<HTMLElement>("[data-window-open]");
    if (a?.dataset.windowOpen) loadBody(hrefOf(a.dataset.windowOpen)).catch(() => {});
  };

  const onCancel = (e: Event) => {
    e.preventDefault();
    requestClose();
  };
  const onBackdrop = (e: MouseEvent) => {
    if (e.target === dialog) requestClose();
  };
  const closeBtn = dialog.querySelector<HTMLButtonElement>("[data-window-close]");
  const onCloseBtn = () => requestClose();

  // 좁은 화면: 제목 막대를 아래로 끌어내리면 닫힌다
  const drag = dialog.querySelector<HTMLElement>("[data-window-drag]");
  let startY: number | null = null;
  let dy = 0;
  const onDown = (e: PointerEvent) => {
    if (!isMobile() || (e.target as Element).closest("button")) return;
    startY = e.clientY;
    dy = 0;
    drag?.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (startY === null) return;
    dy = Math.max(0, e.clientY - startY);
    panel.style.transform = `translateY(${dy}px)`;
  };
  const onUp = () => {
    if (startY === null) return;
    startY = null;
    if (dy > 110) requestClose();
    else {
      if (canAnimate(panel) && dy > 0)
        panel.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 200, easing: "ease-out" });
      panel.style.transform = "";
    }
  };

  const doc = root as unknown as Document;
  doc.addEventListener("click", onClick as EventListener);
  doc.addEventListener("pointerover", onPrefetch);
  doc.addEventListener("focusin", onPrefetch);
  window.addEventListener("popstate", onPop);
  dialog.addEventListener("cancel", onCancel);
  dialog.addEventListener("click", onBackdrop);
  dialog.addEventListener("close", onClose);
  closeBtn?.addEventListener("click", onCloseBtn);
  drag?.addEventListener("pointerdown", onDown);
  drag?.addEventListener("pointermove", onMove);
  drag?.addEventListener("pointerup", onUp);
  drag?.addEventListener("pointercancel", onUp);

  return () => {
    doc.removeEventListener("click", onClick as EventListener);
    doc.removeEventListener("pointerover", onPrefetch);
    doc.removeEventListener("focusin", onPrefetch);
    window.removeEventListener("popstate", onPop);
    dialog.removeEventListener("cancel", onCancel);
    dialog.removeEventListener("click", onBackdrop);
    dialog.removeEventListener("close", onClose);
    closeBtn?.removeEventListener("click", onCloseBtn);
    drag?.removeEventListener("pointerdown", onDown);
    drag?.removeEventListener("pointermove", onMove);
    drag?.removeEventListener("pointerup", onUp);
    drag?.removeEventListener("pointercancel", onUp);
    contentCleanup();
    if (dialog.open) dialog.close();
  };
}
