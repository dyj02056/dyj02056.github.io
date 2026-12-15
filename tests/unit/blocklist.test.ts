import { describe, expect, it } from "vitest";
import { blocklistMode, loadBlocklist } from "../privacy/blocklist";

const NOFILE = "no-such-dir/.privacy-blocklist";

describe("blocklistMode (M1·M9)", () => {
  it("목록이 있으면 ok", () => {
    expect(blocklistMode({ PRIVACY_BLOCKLIST: "a\nb" }, NOFILE)).toBe("ok");
  });
  it("목록이 없으면 로컬은 skip", () => {
    expect(blocklistMode({}, NOFILE)).toBe("skip");
  });
  it("CI에서 비었거나 공백뿐이면 fail (조용히 통과하지 않는다)", () => {
    expect(blocklistMode({ CI: "true" }, NOFILE)).toBe("fail");
    expect(blocklistMode({ CI: "true", PRIVACY_BLOCKLIST: " \n\t\r\n" }, NOFILE)).toBe("fail");
  });
  it("loadBlocklist는 비면 던지고 메시지에 목록 내용을 담지 않는다", () => {
    expect(() => loadBlocklist({ PRIVACY_BLOCKLIST: "  \n" }, NOFILE)).toThrow(/blocklist missing/);
  });
});
