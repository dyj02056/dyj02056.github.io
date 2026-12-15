/**
 * 목차의 현재 위치(M11). a[data-toc="<섹션 id>"] 중 화면 가운데 띠에 들어온 섹션의 링크에 aria-current="true".
 */
export function initToc(root: ParentNode = document): () => void {
  const links = [...root.querySelectorAll<HTMLAnchorElement>("a[data-toc]")];
  const byId = new Map(links.map((a) => [a.dataset.toc!, a]));
  const targets = [...byId.keys()].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  if (!targets.length || typeof IntersectionObserver !== "function") return () => {};

  const current = (id: string) => {
    for (const [key, a] of byId) {
      if (key === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    }
  };
  const io = new IntersectionObserver(
    (entries) => {
      const hit = entries.filter((e) => e.isIntersecting).at(-1);
      if (hit) current(hit.target.id);
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  targets.forEach((t) => io.observe(t));
  return () => io.disconnect();
}
