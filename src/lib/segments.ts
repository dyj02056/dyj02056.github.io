export type Seg =
  | { kind: "text"; text: string }
  | { kind: "mark"; text: string }
  | { kind: "link"; text: string; href: string };

export type SegmentOptions = {
  /** 형광펜으로 칠할 구절 */
  marks?: string[];
  /** 이름 → 링크 주소 */
  links?: Record<string, string>;
  /** URL·이메일을 자동으로 링크 */
  autolink?: boolean;
};

const URL_RE = String.raw`https?:\/\/[^\s)]+`;
const EMAIL_RE = String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 한 줄의 글을 text / mark / link 조각으로 나눈다. 조각을 이으면 원래 글과 같다. */
export function segment(text: string, opts: SegmentOptions = {}): Seg[] {
  const marks = opts.marks ?? [];
  const links = opts.links ?? {};
  const literals = [...marks, ...Object.keys(links)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escape);
  const parts = [...literals];
  if (opts.autolink) parts.push(URL_RE, EMAIL_RE);
  if (parts.length === 0) return text ? [{ kind: "text", text }] : [];

  const re = new RegExp(parts.join("|"), "g");
  const out: Seg[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const hit = m[0];
    const at = m.index;
    if (at > last) out.push({ kind: "text", text: text.slice(last, at) });
    if (marks.includes(hit)) out.push({ kind: "mark", text: hit });
    else if (Object.hasOwn(links, hit)) out.push({ kind: "link", text: hit, href: links[hit] });
    else if (hit.includes("@") && !hit.startsWith("http")) out.push({ kind: "link", text: hit, href: `mailto:${hit}` });
    else out.push({ kind: "link", text: hit, href: hit });
    last = at + hit.length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}
