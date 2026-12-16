/** 본문 h2 id → 한국어 이름. 창은 문제 → 해결 → 근거 순서로 읽히도록 이 이름을 앞에 붙인다. */
export const HEADING_LABELS: Record<string, string> = {
  why: "문제",
  structure: "구조",
  features: "해결",
  result: "근거",
  "my-role": "내 역할",
  troubleshoot: "막힌 곳과 해결",
  limit: "한계",
};

/**
 * 렌더된 마크다운 HTML의 h2에 한국어 이름을 붙인다.
 * `<h2 id="why">WHY</h2>` → `<h2 id="why"><span class="h-ko">문제</span> <span class="h-en">WHY</span></h2>`
 * 모르는 id나 id 없는 h2는 그대로 둔다. id는 그대로라 splitAfterHeadings와 함께 쓸 수 있다.
 */
export function labelHeadings(html: string): string {
  return html.replace(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g, (all, id: string, inner: string) => {
    const ko = HEADING_LABELS[id];
    return ko ? `<h2 id="${id}"><span class="h-ko">${ko}</span> <span class="h-en">${inner}</span></h2>` : all;
  });
}
