import { applyMotion, isMotionOff, MOTION_EVENT, onMotionToggle } from "./motion-pref";
import { initReveal } from "./reveal";
import { initFolds } from "./fold";
import { initToc } from "./toc";
import { typeText } from "./typewriter";
import { initCountUp } from "./countup";
import { initLightbox } from "./lightbox";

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
 * 첫 화면 시퀀스(PRD M1~M5): whoami 타자 → 이름 타자 → 형광펜 → 여백 메모.
 * h1·명령어는 HTML에 완성 텍스트로 있고, 움직임이 켜져 있을 때만 타자 직전에 비운다.
 * abort되면(페이지 이탈·움직임 끄기) 즉시 최종 상태.
 * 뒤로 가기로 돌아온 문서(html[data-back], M12)는 다시 타자하지 않고 바로 최종 상태.
 */
export async function runHero(root: ParentNode, signal: AbortSignal): Promise<void> {
  const cmd = root.querySelector<HTMLElement>("#cmd");
  const name = root.querySelector<HTMLElement>("#name");
  if (!cmd || !name || isMotionOff() || signal.aborted) return;

  const seq = name.closest("[data-sequence]") ?? root;
  const mark = seq.querySelector(".mark[data-reveal]");
  const note = seq.querySelector(".note[data-reveal]");
  const h1 = name.closest("h1");
  const cmdText = cmd.textContent ?? "";
  const nameText = name.textContent ?? "";

  const finish = () => {
    cmd.textContent = cmdText;
    name.textContent = nameText;
    h1?.removeAttribute("aria-label");
    mark?.classList.add("is-on");
    note?.classList.add("is-on");
  };
  if (document.documentElement.hasAttribute("data-back")) return finish();
  signal.addEventListener("abort", finish, { once: true });

  await sleep(900, signal);
  if (signal.aborted) return;
  // 타자 시작 직전에만 비운다. 비어 있는 동안에도 제목은 읽히도록 aria-label.
  h1?.setAttribute("aria-label", nameText);
  name.textContent = "";
  await typeText(cmd, cmdText, { signal });
  if (signal.aborted) return;
  await sleep(350, signal);
  await typeText(name, nameText, { base: 140, signal });
  if (signal.aborted) return;
  mark?.classList.add("is-on");
  await sleep(500, signal);
  if (signal.aborted) return;
  signal.removeEventListener("abort", finish);
  // 글자별 .ink <span>을 걷어 내고 aria-label을 뗀다(남겨 두면 제목 이름이 "정 성 원"으로 읽힌다).
  // 마지막 글자의 잉크 연출(0.09s)이 끝난 뒤라 화면은 그대로다.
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
    cleanups.push(initReveal(root), initFolds(root), initToc(root), initCountUp(root), initLightbox(root));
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
 * Base.astro에서 한 번 부른다.
 * 첫 문서는 DOM이 준비되는 즉시 붙인다(window load를 기다리지 않음 — 이미지가 느려도 내용이 숨지 않게).
 * 이후 ClientRouter 전환은 astro:page-load에 붙이고 astro:before-swap에 뗀다.
 * motionReady는 실제로 붙인 뒤에만 표시한다. 붙이다 실패하면 data-motion="off" + data-failsafe로 최종 상태(접힌 내용 포함)를 보여 준다.
 */
export function setup(): () => void {
  const html = document.documentElement;
  const w = window as Window & { __motionSetup?: boolean };
  if (w.__motionSetup) return () => {};
  w.__motionSetup = true;

  let cleanup = () => {};
  let mounted = false; // 현재 문서(본문)에 붙어 있는가. before-swap에서 내린다.

  const mount = () => {
    if (mounted) return; // 첫 로드의 astro:page-load(=window load)는 이미 붙인 뒤에 온다
    mounted = true;
    try {
      cleanup = mountPage();
      html.dataset.motionReady = "1";
    } catch {
      // 최종 상태로 보여 준다: 연출 끄기 + 접힌 본문까지 펼침(CSS html[data-failsafe]).
      html.dataset.motion = "off";
      html.dataset.failsafe = "";
      document.querySelectorAll<HTMLElement>(".fold-body").forEach((b) => (b.inert = false));
    }
  };
  const unmount = () => {
    cleanup();
    cleanup = () => {};
    mounted = false;
  };
  // M12: 뒤로 가기 전환이면 html[data-back] (전환 방향 CSS와 타자 생략에 쓴다).
  // data-nav: 한 번이라도 전환된 문서. 첫 로드용 종이 등장(M1)을 끄고 전환(M8)에 맡긴다.
  let back = false;
  const applyBack = () => {
    html.toggleAttribute("data-back", back);
    html.setAttribute("data-nav", "");
  };
  const beforePrep = (e: Event) => {
    back = (e as Event & { direction?: string }).direction === "back";
    applyBack();
  };
  // 새 문서의 <html> 속성이 덮어쓰므로 다시 붙인다.
  const afterSwap = () => {
    applyMotion();
    applyBack();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
  document.addEventListener("astro:page-load", mount);
  document.addEventListener("astro:before-preparation", beforePrep);
  document.addEventListener("astro:before-swap", unmount);
  document.addEventListener("astro:after-swap", afterSwap);

  /** 테스트용 해제. 페이지에서는 부르지 않는다. */
  return () => {
    unmount();
    document.removeEventListener("DOMContentLoaded", mount);
    document.removeEventListener("astro:page-load", mount);
    document.removeEventListener("astro:before-preparation", beforePrep);
    document.removeEventListener("astro:before-swap", unmount);
    document.removeEventListener("astro:after-swap", afterSwap);
    html.removeAttribute("data-back");
    html.removeAttribute("data-nav");
    w.__motionSetup = false;
  };
}
