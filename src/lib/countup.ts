import { isMotionOff } from "./motion-pref";

/** 첫 숫자: 쉼표 묶음과 소수 허용 (예: 1,492 · 2.7 · 13.4) */
const NUM = /\d[\d,]*(?:\.\d+)?/;

export interface CountOptions {
  /** 전체 시간(ms). 기본 1200 */
  duration?: number;
  now?: () => number;
  raf?: (cb: FrameRequestCallback) => number;
}

/**
 * el.dataset.count의 첫 숫자를 0→값으로 센다(M9). 숫자가 둘 이상이면 세지 않는다. 앞뒤 문자, 소수 자릿수, 쉼표 형식을 지킨다.
 * 끝나면 원문 그대로. 숫자가 없거나 움직임이 꺼져 있으면(도중에 꺼져도) 즉시 최종값.
 */
export function countUp(el: HTMLElement, opts: CountOptions = {}): void {
  const { duration = 1200, now = () => performance.now(), raf = (cb) => requestAnimationFrame(cb) } = opts;
  const src = el.dataset.count ?? el.textContent ?? "";
  const m = NUM.exec(src);
  // 숫자가 둘 이상("v0.1.0 → v0.18.0")이면 한 숫자만 세면 어색하니 최종 텍스트 그대로.
  const multi = new RegExp(NUM.source, "g");
  const many = (src.match(multi)?.length ?? 0) > 1;
  if (!m || many || isMotionOff()) {
    el.textContent = src;
    return;
  }

  const raw = m[0];
  const pre = src.slice(0, m.index);
  const post = src.slice(m.index + raw.length);
  const decimals = raw.split(".")[1]?.length ?? 0;
  const comma = raw.includes(",");
  const target = parseFloat(raw.replace(/,/g, ""));
  const fmt = (v: number) => {
    let s = v.toFixed(decimals);
    if (comma) {
      const [int, frac] = s.split(".");
      s = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? `.${frac}` : "");
    }
    return pre + s + post;
  };

  const start = now();
  const tick = () => {
    const t = Math.min(1, (now() - start) / duration);
    if (t >= 1 || isMotionOff()) {
      el.textContent = src;
      return;
    }
    el.textContent = fmt(target * (1 - (1 - t) ** 3)); // ease-out
    raf(tick);
  };
  el.textContent = fmt(0);
  raf(tick);
}

/** 상세 페이지의 [data-count]가 화면에 절반 들어오면 한 번 센다. 해제 함수를 돌려준다. */
export function initCountUp(root: ParentNode = document): () => void {
  const els = [...root.querySelectorAll<HTMLElement>("[data-count]")];
  // 꺼져 있으면 HTML의 최종값을 그대로 둔다
  if (els.length === 0 || isMotionOff() || typeof IntersectionObserver !== "function") return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        countUp(e.target as HTMLElement);
      }
    },
    { threshold: 0.5 },
  );
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
