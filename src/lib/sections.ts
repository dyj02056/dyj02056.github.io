/**
 * 렌더된 마크다운 HTML을 지정한 h2(id) 바로 뒤에서 자른다.
 * 결과는 ids.length + 1 조각이고, 이어 붙이면 원문과 같다.
 * 조각 사이에 구조도·수치 막대 같은 컴포넌트를 끼워 넣는 데 쓴다(상세 페이지).
 * 없는 제목은 빈 조각이 되어, 끼워 넣을 것은 앞 조각 바로 뒤에 붙는다.
 */
export function splitAfterHeadings(html: string, ids: string[]): string[] {
  const parts: string[] = [];
  let cursor = 0;
  for (const id of ids) {
    const at = html.indexOf(`<h2 id="${id}"`, cursor);
    const close = at < 0 ? -1 : html.indexOf("</h2>", at);
    if (close < 0) {
      parts.push("");
      continue;
    }
    const end = close + "</h2>".length;
    parts.push(html.slice(cursor, end));
    cursor = end;
  }
  parts.push(html.slice(cursor));
  return parts;
}
