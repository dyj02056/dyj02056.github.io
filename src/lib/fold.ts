/**
 * 접히는 섹션. [data-fold] > button.fold-toggle + .fold-body > .flap > .line
 * 닫힘: aria-expanded="false", 본문 inert. 열림: .is-open, inert 해제, 줄마다 --i(순차 등장).
 * 버튼이므로 Enter/Space는 브라우저가 click으로 바꿔 준다.
 */
export function initFolds(root: ParentNode = document): () => void {
  const offs: (() => void)[] = [];
  for (const sec of root.querySelectorAll<HTMLElement>("[data-fold]")) {
    const button = sec.querySelector<HTMLButtonElement>(":scope > .fold-toggle");
    const body = sec.querySelector<HTMLElement>(":scope > .fold-body");
    if (!button || !body) continue;

    const set = (open: boolean) => {
      sec.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      body.inert = !open;
      if (open) {
        body.querySelectorAll<HTMLElement>(":scope > .flap > .line").forEach((l, i) => l.style.setProperty("--i", String(i)));
      }
    };
    set(button.getAttribute("aria-expanded") === "true");

    const onClick = () => set(button.getAttribute("aria-expanded") !== "true");
    button.addEventListener("click", onClick);
    offs.push(() => button.removeEventListener("click", onClick));
  }
  return () => offs.forEach((f) => f());
}
