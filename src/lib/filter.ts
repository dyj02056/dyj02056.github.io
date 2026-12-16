/**
 * 바탕화면 분야 고르기. [data-filter="all|ai|security"] 버튼(aria-pressed)과 [data-apps] 안의 [data-cat] 아이콘.
 * 고른 분야가 아닌 아이콘은 .is-dim(흐려지며 뒤로 물러남). 숨기지 않으므로 여전히 누를 수 있다.
 */
export function initFilter(root: ParentNode = document): () => void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const apps = [...root.querySelectorAll<HTMLElement>("[data-apps] [data-cat]")];
  if (buttons.length === 0) return () => {};

  const set = (filter: string) => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
    for (const a of apps) {
      const cats = (a.dataset.cat ?? "").split(" ");
      a.classList.toggle("is-dim", filter !== "all" && !cats.includes(filter));
    }
  };

  const offs = buttons.map((b) => {
    const onClick = () => set(b.dataset.filter ?? "all");
    b.addEventListener("click", onClick);
    return () => b.removeEventListener("click", onClick);
  });
  return () => offs.forEach((f) => f());
}
