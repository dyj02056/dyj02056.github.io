import { isMotionOff, MOTION_EVENT } from "./motion-pref";

const STAGGER = 90;

/**
 * [data-reveal] 요소가 화면에 30% 들어오면 .is-on을 붙인다(같은 배치는 90ms 간격).
 * [data-sequence] 안의 요소는 타자 시퀀스(init.ts)가 직접 켜므로 관찰하지 않는다.
 * 움직임이 꺼져 있으면 전부 즉시 .is-on.
 */
export function initReveal(root: ParentNode = document): () => void {
  const all = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
  const showAll = () => all.forEach((el) => el.classList.add("is-on"));

  if (isMotionOff() || typeof IntersectionObserver !== "function") {
    showAll();
    return () => {};
  }

  const timers = new Set<ReturnType<typeof setTimeout>>();
  const io = new IntersectionObserver(
    (entries) => {
      let n = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        if (n === 0) el.classList.add("is-on");
        else {
          const t = setTimeout(() => {
            timers.delete(t);
            el.classList.add("is-on");
          }, n * STAGGER);
          timers.add(t);
        }
        n++;
      }
    },
    { threshold: 0.3 },
  );
  for (const el of all) if (!el.closest("[data-sequence]")) io.observe(el);

  const stop = () => {
    io.disconnect();
    timers.forEach(clearTimeout);
    timers.clear();
    document.removeEventListener(MOTION_EVENT, onMotion);
  };
  const onMotion = (e: Event) => {
    if ((e as CustomEvent<{ off: boolean }>).detail.off) {
      stop();
      showAll();
    }
  };
  document.addEventListener(MOTION_EVENT, onMotion);
  return stop;
}
