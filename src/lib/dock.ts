/**
 * 떠 있는 연락 독. 첫 화면(.hero)이 보이는 동안은 숨기고, 지나가면 html[data-dock]로 보여 준다.
 * 창이 열려 있을 때 숨기는 것은 CSS(html[data-window])가 맡는다.
 */
export function initDock(root: ParentNode = document): () => void {
  const html = document.documentElement;
  const hero = root.querySelector<HTMLElement>(".hero");
  const dock = root.querySelector<HTMLElement>(".dock");
  if (!dock) return () => {};
  if (!hero || typeof IntersectionObserver !== "function") {
    html.dataset.dock = "";
    return () => delete html.dataset.dock;
  }
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) delete html.dataset.dock;
    else html.dataset.dock = "";
  });
  io.observe(hero);
  return () => {
    io.disconnect();
    delete html.dataset.dock;
  };
}
