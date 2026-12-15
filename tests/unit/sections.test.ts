import { describe, expect, test } from "vitest";
import { splitAfterHeadings } from "../../src/lib/sections";

const HTML =
  '<h2 id="why">WHY</h2><p>a</p><h2 id="structure">STRUCTURE</h2><p>b</p><h2 id="result">RESULT</h2><ul><li>c</li></ul><h2 id="limit">LIMIT</h2>';

describe("splitAfterHeadings", () => {
  test("각 h2 바로 뒤에서 자르고, 이어 붙이면 원문", () => {
    const parts = splitAfterHeadings(HTML, ["structure", "result"]);
    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe('<h2 id="why">WHY</h2><p>a</p><h2 id="structure">STRUCTURE</h2>');
    expect(parts[1]).toBe('<p>b</p><h2 id="result">RESULT</h2>');
    expect(parts[2]).toBe('<ul><li>c</li></ul><h2 id="limit">LIMIT</h2>');
    expect(parts.join("")).toBe(HTML);
  });

  test("없는 제목은 빈 조각(삽입물은 앞 조각 바로 뒤에 붙는다)", () => {
    const parts = splitAfterHeadings(HTML, ["nope", "result"]);
    expect(parts[0]).toBe("");
    expect(parts.join("")).toBe(HTML);
  });

  test("id 접두 일치는 무시(structure-2 ≠ structure)", () => {
    const html = '<h2 id="structure-2">x</h2><p>y</p>';
    expect(splitAfterHeadings(html, ["structure"])).toEqual(["", html]);
  });
});
