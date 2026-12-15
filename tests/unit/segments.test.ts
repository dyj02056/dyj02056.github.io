import { describe, expect, test } from "vitest";
import { segment } from "../../src/lib/segments";

describe("segment", () => {
  test("표시 없는 글은 text 하나", () => {
    expect(segment("그냥 글")).toEqual([{ kind: "text", text: "그냥 글" }]);
  });

  test("marks는 형광펜 조각으로", () => {
    expect(segment("16일간 커밋 72개로 개선", { marks: ["커밋 72개"] })).toEqual([
      { kind: "text", text: "16일간 " },
      { kind: "mark", text: "커밋 72개" },
      { kind: "text", text: "로 개선" },
    ]);
  });

  test("links는 이름을 링크로, 여러 번 나와도 모두", () => {
    const segs = segment("login-watchdog, doc-chatbot, login-watchdog(팀)", {
      links: { "login-watchdog": "https://x/lw", "doc-chatbot": "https://x/dc" },
    });
    expect(segs.filter((s) => s.kind === "link")).toEqual([
      { kind: "link", text: "login-watchdog", href: "https://x/lw" },
      { kind: "link", text: "doc-chatbot", href: "https://x/dc" },
      { kind: "link", text: "login-watchdog", href: "https://x/lw" },
    ]);
    expect(segs.map((s) => s.text).join("")).toBe("login-watchdog, doc-chatbot, login-watchdog(팀)");
  });

  test("긴 이름이 짧은 이름보다 먼저 잡힌다", () => {
    const segs = segment("ab abc", { marks: ["ab", "abc"] });
    expect(segs).toEqual([
      { kind: "mark", text: "ab" },
      { kind: "text", text: " " },
      { kind: "mark", text: "abc" },
    ]);
  });

  test("autolink: URL과 이메일", () => {
    expect(segment("email: a.b@c.com", { autolink: true })).toEqual([
      { kind: "text", text: "email: " },
      { kind: "link", text: "a.b@c.com", href: "mailto:a.b@c.com" },
    ]);
    expect(segment("github: https://github.com/x", { autolink: true })).toEqual([
      { kind: "text", text: "github: " },
      { kind: "link", text: "https://github.com/x", href: "https://github.com/x" },
    ]);
  });

  test("정규식 특수문자가 든 표시어도 글자 그대로", () => {
    expect(segment("a (b) c", { marks: ["(b)"] })[1]).toEqual({ kind: "mark", text: "(b)" });
  });
});
