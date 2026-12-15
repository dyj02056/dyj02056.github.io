import { vi } from "vitest";

/** matchMedia 목. reduce=true면 prefers-reduced-motion이 켜진 것으로 본다. */
export function stubReducedMotion(reduce: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((q: string) => ({
      matches: reduce && q.includes("reduce"),
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
}

/** IntersectionObserver 목. 만든 인스턴스를 모아 두고 trigger로 교차 콜백을 부른다. */
export class FakeIO {
  static instances: FakeIO[] = [];
  observed = new Set<Element>();
  disconnect = vi.fn(() => this.observed.clear());
  constructor(
    public cb: IntersectionObserverCallback,
    public opts?: IntersectionObserverInit,
  ) {
    FakeIO.instances.push(this);
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  takeRecords() {
    return [];
  }
  trigger(els: Element[], isIntersecting = true) {
    this.cb(
      els.map((target) => ({ target, isIntersecting }) as IntersectionObserverEntry),
      this as unknown as IntersectionObserver,
    );
  }
}

export function stubIO(): void {
  FakeIO.instances = [];
  vi.stubGlobal("IntersectionObserver", FakeIO);
}

export function resetMotionDom(): void {
  localStorage.clear();
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.motionReady;
  delete document.documentElement.dataset.back;
  delete document.documentElement.dataset.nav;
  document.body.innerHTML = "";
}
