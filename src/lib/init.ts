import { isMotionOff, MOTION_EVENT, onMotionToggle } from "./motion-pref";
import { initReveal } from "./reveal";
import { initFolds } from "./fold";
import { initToc } from "./toc";
import { typeText } from "./typewriter";
import { initCountUp } from "./countup";
import { initLightbox } from "./lightbox";
import { initWindows } from "./window";
import { initFilter } from "./filter";
import { initDock } from "./dock";

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const t = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    function done() {
      clearTimeout(t);
      resolve();
    }
  });

/**
 * 첫 화면 시퀀스: 헤드라인 줄이 차례로 떠오름 → 강조 밑줄 → 주석 줄(#typed) 타자 → CTA.
 * [data-sequence] 안의 [data-reveal]은 #typed보다 앞이면 타자 전에, 뒤면 타자 뒤에 켠다.
 * #typed는 HTML에 완성 텍스트로 있고(화면 낭독용 사본은 .sr-only), 움직임이 켜져 있을 때만 타자 직전에 비운다.
 * abort되면(페이지 이탈·움직임 끄기) 즉시 최종 상태.
 */
export async function runHero(root: ParentNode, signal: AbortSignal): Promise<void> {
  const seq = root.querySelector<HTMLElement>("[data-sequence]");
  const typed = seq?.querySelector<HTMLElement>("#typed");
  if (!seq || !typed) return;

  const items = [...seq.querySelectorAll<HTMLElement>("[data-reveal]")];
  const before = items.filter((el) => el.compareDocumentPosition(typed) & Node.DOCUMENT_POSITION_FOLLOWING);
  const after = items.filter((el) => !before.includes(el));
  const text = typed.textContent ?? "";

  const finish = () => {
    typed.textContent = text; // 글자별 .ink <span>을 걷어 낸다
    typed.dataset.state = "done";
    items.forEach((el) => el.classList.add("is-on"));
  };
  if (isMotionOff() || signal.aborted) return finish();
  signal.addEventListener("abort", finish, { once: true });

  const showEach = async (els: HTMLElement[], gap: number) => {
    for (const el of els) {
      if (signal.aborted) return;
      el.classList.add("is-on");
      await sleep(gap, signal);
    }
  };

  await sleep(200, signal);
  await showEach(before, 220);
  await sleep(250, signal);
  if (signal.aborted) return;
  typed.dataset.state = "typing";
  await typeText(typed, text, { base: 34, signal });
  if (signal.aborted) return;
  await sleep(150, signal);
  await showEach(after, 120);
  if (signal.aborted) return;
  signal.removeEventListener("abort", finish);
  finish();
}

/** 한 페이지분 연결. 해제 함수를 돌려준다(멱등: 해제 후 다시 불러도 리스너가 겹치지 않음). */
export function mountPage(root: ParentNode = document): () => void {
  const ac = new AbortController();
  const onMotion = (e: Event) => {
    if ((e as CustomEvent<{ off: boolean }>).detail.off) ac.abort();
  };
  document.addEventListener(MOTION_EVENT, onMotion);

  const cleanups: (() => void)[] = [];
  const runAll = () => cleanups.splice(0).forEach((f) => f());
  try {
    for (const t of root.querySelectorAll<HTMLButtonElement>("[data-motion-toggle]")) cleanups.push(onMotionToggle(t));
    cleanups.push(
      initReveal(root),
      initFolds(root),
      initToc(root),
      initCountUp(root),
      initLightbox(root),
      initFilter(root),
      initDock(root),
      initWindows(root),
    );
    cleanups.push(
      () => ac.abort(),
      () => document.removeEventListener(MOTION_EVENT, onMotion),
    );
  } catch (e) {
    // 중간에 실패하면 이미 붙인 것들을 먼저 뗀다(리스너·옵저버가 남지 않게).
    cleanups.push(
      () => ac.abort(),
      () => document.removeEventListener(MOTION_EVENT, onMotion),
    );
    runAll();
    throw e;
  }
  // 시퀀스가 예외로 끊겨도 abort → finish로 최종 상태가 된다.
  runHero(root, ac.signal).catch(() => ac.abort());
  return runAll;
}

/**
 * Base.astro에서 한 번 부른다. DOM이 준비되는 즉시 붙인다(window load를 기다리지 않음 — 이미지가 느려도 내용이 숨지 않게).
 * motionReady는 실제로 붙인 뒤에만 표시한다. 붙이다 실패하면 data-motion="off" + data-failsafe로 최종 상태(접힌 내용 포함)를 보여 준다.
 */
export function setup(): () => void {
  const html = document.documentElement;
  const w = window as Window & { __motionSetup?: boolean };
  if (w.__motionSetup) return () => {};
  w.__motionSetup = true;

  let cleanup = () => {};
  const mount = () => {
    try {
      cleanup = mountPage();
      html.dataset.motionReady = "1";
    } catch {
      html.dataset.motion = "off";
      html.dataset.failsafe = "";
      document.querySelectorAll<HTMLElement>(".fold-body").forEach((b) => (b.inert = false));
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();

  /** 테스트용 해제. 페이지에서는 부르지 않는다. */
  return () => {
    cleanup();
    document.removeEventListener("DOMContentLoaded", mount);
    w.__motionSetup = false;
  };
}
