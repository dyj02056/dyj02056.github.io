/**
 * 움직임 설정. localStorage["motion"]="off"(사용자 끄기) 또는 prefers-reduced-motion이면 꺼짐.
 * 실효 상태는 <html data-motion="on|off">로 CSS(motion.css)에 전달한다.
 */

export const MOTION_EVENT = "motionchange";
const KEY = "motion";

function stored(): boolean {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}

function reduced(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 움직임이 꺼져 있는가(사용자 끄기, OS 설정, 또는 fail-safe로 이미 off가 된 문서). */
export function isMotionOff(): boolean {
  return stored() || reduced() || document.documentElement.dataset.motion === "off";
}

/** 저장된 설정으로 data-motion을 다시 붙인다(ClientRouter가 <html> 속성을 갈아끼운 뒤). */
export function applyMotion(): void {
  document.documentElement.dataset.motion = stored() || reduced() ? "off" : "on";
}

export function setMotionOff(off: boolean): void {
  try {
    if (off) localStorage.setItem(KEY, "off");
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장이 막혀도 이 페이지에서는 적용한다 */
  }
  const effective = off || reduced();
  document.documentElement.dataset.motion = effective ? "off" : "on";
  document.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: { off: effective } }));
}

/** 움직임 끄기 버튼. aria-pressed="true"가 꺼진 상태. 해제 함수를 돌려준다. */
export function onMotionToggle(button: HTMLButtonElement): () => void {
  if (reduced()) {
    // OS 설정으로 꺼져 있으면 이 버튼으로 다시 켤 수 없다.
    button.setAttribute("aria-pressed", "true");
    button.disabled = true;
    button.title = "기기 설정(동작 줄이기)으로 꺼져 있습니다";
    return () => {};
  }
  // fail-safe가 data-motion을 강제로 off로 만든 경우는 사용자 설정이 아니므로 저장값만 본다.
  button.setAttribute("aria-pressed", String(stored()));
  const onClick = () => {
    const off = button.getAttribute("aria-pressed") !== "true";
    setMotionOff(off);
    button.setAttribute("aria-pressed", String(off));
  };
  button.addEventListener("click", onClick);
  return () => button.removeEventListener("click", onClick);
}
