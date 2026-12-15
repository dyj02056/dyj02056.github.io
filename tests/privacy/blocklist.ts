import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const norm = (s: string) => s.normalize("NFC");

const DEFAULT_FILE = () => resolve(process.cwd(), ".privacy-blocklist");

function readList(env: NodeJS.ProcessEnv, file: string): string[] {
  let raw = env.PRIVACY_BLOCKLIST ?? "";
  if (!raw.trim()) raw = existsSync(file) ? readFileSync(file, "utf8") : "";
  return raw
    .split(/\r?\n/)
    .map((l) => norm(l.trim()))
    .filter(Boolean);
}

export function loadBlocklist(env: NodeJS.ProcessEnv = process.env, file = DEFAULT_FILE()): string[] {
  const list = readList(env, file);
  if (list.length === 0) {
    throw new Error("privacy blocklist missing: create .privacy-blocklist or set PRIVACY_BLOCKLIST");
  }
  return list;
}

/**
 * 테스트가 금지어 목록을 쓸 수 있는지.
 * - "ok": 목록 있음
 * - "skip": 목록 없음(로컬 새 클론) → 개인정보 단언만 건너뛴다
 * - "fail": 목록 없음 + CI → 조용히 통과하면 안 되므로 실패시킨다
 */
export function blocklistMode(env: NodeJS.ProcessEnv = process.env, file = DEFAULT_FILE()): "ok" | "skip" | "fail" {
  if (readList(env, file).length > 0) return "ok";
  return env.CI ? "fail" : "skip";
}

/** 본문에 포함된 금지 항목을 반환한다. 원문 노출을 피하려면 호출 측에서 `#<index>`로 표기. */
export function findBlocked(text: string, list: string[]): string[] {
  const t = norm(text);
  return list.filter((w) => t.includes(norm(w)));
}

export function blockedIndexes(text: string, list: string[]): string[] {
  const t = norm(text);
  return list.flatMap((w, i) => (t.includes(norm(w)) ? [`#${i}`] : []));
}
