import { isMotionOff } from "./motion-pref";

export interface TypeOptions {
  /** 글자당 기본 지연(ms). 기본 55 */
  base?: number;
  /** 0..1 난수. 테스트에서 고정 */
  rand?: () => number;
  /** abort되면 남은 글자를 한 번에 채우고 끝낸다 */
  signal?: AbortSignal;
}

/**
 * el을 비우고 text를 한 글자씩 <span class="ink">로 찍는다.
 * 지연 = base + rand()*base*0.9 + (공백이면 base*1.5). 움직임이 꺼져 있으면 즉시 전체 텍스트.
 */
export function typeText(el: HTMLElement, text: string, opts: TypeOptions = {}): Promise<void> {
  const { base = 55, rand = Math.random, signal } = opts;
  if (isMotionOff() || signal?.aborted) {
    el.textContent = text;
    return Promise.resolve();
  }

  const chars = [...text];
  el.textContent = "";
  return new Promise((resolve, reject) => {
    let i = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      resolve();
    };
    const onAbort = () => {
      el.textContent = text;
      finish();
    };
    const step = () => {
      try {
        const ch = chars[i++];
        const s = document.createElement("span");
        s.className = "ink";
        s.textContent = ch;
        el.appendChild(s);
        if (i >= chars.length) return finish();
        timer = setTimeout(step, base + rand() * base * 0.9 + (ch === " " ? base * 1.5 : 0));
      } catch (err) {
        // 타이머 안의 예외는 Promise로 전달해야 호출자가 최종 상태로 정리할 수 있다
        signal?.removeEventListener("abort", onAbort);
        el.textContent = text;
        reject(err);
      }
    };
    signal?.addEventListener("abort", onAbort);
    if (chars.length === 0) finish();
    else step();
  });
}
