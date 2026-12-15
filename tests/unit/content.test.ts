import { describe, expect, it } from "vitest";
import { sections, skills, studyNotes } from "../../src/data/resume";
import { blockedIndexes, blocklistMode, loadBlocklist } from "../privacy/blocklist";

// 새 클론에는 .privacy-blocklist가 없다: 로컬에서는 금지어 단언만 건너뛰고, CI에서는 loadBlocklist가 던져 실패한다.
const privacyIt = blocklistMode() === "skip" ? it.skip : it;
const projects = import.meta.glob("/src/content/projects/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("resume data", () => {
  it("섹션 id는 01~06", () => {
    expect(sections.map((s) => s.id)).toEqual(["01", "02", "03", "04", "05", "06"]);
  });
  privacyIt("01 personal은 이메일·GitHub만 공개하고 금지어가 없다", () => {
    const s = JSON.stringify(sections.find((x) => x.id === "01")!.items);
    expect(s).toContain("dyj02056@gmail.com");
    expect(s).toContain("github.com/dyj02056");
    expect(blockedIndexes(s, loadBlocklist())).toEqual([]);
  });
  privacyIt("전체 데이터에 금지어가 없다", () => {
    const s = JSON.stringify({ sections, skills, studyNotes });
    expect(blockedIndexes(s, loadBlocklist())).toEqual([]);
  });
  it("공부 자료 8개는 Notion 링크", () => {
    expect(studyNotes).toHaveLength(8);
    for (const n of studyNotes) expect(n.href.startsWith("https://app.notion.com/p/")).toBe(true);
  });
  it("기술 증거 표는 14행 이상", () => {
    expect(skills.length).toBeGreaterThanOrEqual(14);
  });
});

describe("project markdown", () => {
  const entries = Object.entries(projects);
  it("7개", () => expect(entries).toHaveLength(7));
  it("필수 섹션을 가진다", () => {
    for (const [, md] of entries) {
      for (const h of ["## WHY", "## RESULT", "## LIMIT"]) expect(md).toContain(h);
    }
  });
  privacyIt("금지어가 없다", () => {
    const list = loadBlocklist();
    for (const [path, md] of entries) expect(`${path}: ${blockedIndexes(md, list)}`).toBe(`${path}: `);
  });
  it("wifi-traffic은 '팀원'으로 일반화", () => {
    const md = entries.find(([p]) => p.endsWith("/wifi-traffic.md"))![1];
    expect(md).toContain("팀원");
  });
});
