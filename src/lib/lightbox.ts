/**
 * 확대 보기(M14, 분석 §3.4).
 * .photo-zoom 클릭 → 누른 버튼 기억 → img src(data-full)/alt 설정 → dialog.showModal() → 닫기 버튼에 포커스.
 * 닫기 버튼 | Esc(dialog 기본 동작) | 배경(dialog 자신) 클릭 → close() → 'close' 이벤트에서 누른 버튼으로 포커스 복귀.
 * 열린 동안 페이지 스크롤 잠금, 닫으면 src 비움(재열기 시 이전 사진 깜빡임 방지), dialog 접근 이름=사진 alt.
 * 해제(페이지 이탈, astro:before-swap)하면 열린 창을 닫는다.
 */
export function initLightbox(root: ParentNode = document): () => void {
  const dialog = root.querySelector<HTMLDialogElement>("#lightbox");
  const img = dialog?.querySelector<HTMLImageElement>("img");
  const closeBtn = dialog?.querySelector<HTMLButtonElement>(".lightbox-close");
  if (!dialog || !img || !closeBtn) return () => {};

  const FALLBACK_ALT = "확대한 사진";
  const root_el = document.documentElement;
  if (!img.alt) img.alt = FALLBACK_ALT;
  let trigger: HTMLElement | null = null;
  let prevOverflow: string | null = null; // 열기 전 값. 닫을 때 그대로 되돌린다.
  const unlock = () => {
    if (prevOverflow === null) return;
    root_el.style.overflow = prevOverflow;
    prevOverflow = null;
  };
  const target = root as unknown as EventTarget;

  const onOpen = (e: Event) => {
    const btn = (e.target as Element | null)?.closest?.<HTMLElement>(".photo-zoom");
    if (!btn || !btn.dataset.full) return;
    trigger = btn;
    img.src = btn.dataset.full;
    img.alt = btn.querySelector("img")?.alt || FALLBACK_ALT;
    dialog.setAttribute("aria-label", img.alt);
    if (prevOverflow === null) prevOverflow = root_el.style.overflow;
    root_el.style.overflow = "hidden";
    dialog.showModal();
    closeBtn.focus();
  };
  const onBackdrop = (e: Event) => {
    if (e.target === dialog) dialog.close();
  };
  const onCloseBtn = () => dialog.close();
  const onClose = () => {
    img.removeAttribute("src");
    img.alt = FALLBACK_ALT;
    unlock();
    trigger?.focus();
    trigger = null;
  };

  target.addEventListener("click", onOpen);
  dialog.addEventListener("click", onBackdrop);
  closeBtn.addEventListener("click", onCloseBtn);
  dialog.addEventListener("close", onClose);

  return () => {
    target.removeEventListener("click", onOpen);
    dialog.removeEventListener("click", onBackdrop);
    closeBtn.removeEventListener("click", onCloseBtn);
    dialog.removeEventListener("close", onClose);
    if (dialog.open) dialog.close();
    unlock();
    trigger = null;
  };
}
