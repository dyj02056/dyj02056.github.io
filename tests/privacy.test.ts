import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { blockedIndexes, blocklistMode, loadBlocklist } from "./privacy/blocklist";

const DIST = resolve(process.cwd(), "dist");
const EXTS = new Set([".html", ".js", ".css", ".xml", ".txt", ".svg", ".json", ".webmanifest"]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const mode = blocklistMode();

// 금지 문자열 원문은 어디에도 출력하지 않는다. 실패 시 파일 경로와 목록 번호(#n)만 보고한다.
describe("개인정보 최종 검사 (dist)", () => {
  // mode "fail"(CI인데 목록 없음)이면 loadBlocklist가 던져 테스트가 실패한다.
  test.skipIf(mode === "skip")("dist 산출물에 금지 문자열이 없다", () => {
    const list = loadBlocklist();
    expect(existsSync(DIST), "run npm run build first").toBe(true);
    const files = walk(DIST).filter((f) => EXTS.has(extname(f).toLowerCase()));
    expect(files.length, "dist has no scannable files: run npm run build first").toBeGreaterThan(0);
    const hits = files.flatMap((f) => {
      const idx = blockedIndexes(readFileSync(f, "utf8"), list);
      return idx.length ? [`${relative(DIST, f)} ${idx.join(",")}`] : [];
    });
    expect(hits).toEqual([]);
  });

  test.skipIf(mode !== "skip")("blocklist 없음: 검사 건너뜀 (.privacy-blocklist 또는 PRIVACY_BLOCKLIST 필요)", () => {
    console.warn("privacy scan SKIPPED: blocklist is empty or missing");
  });
});
