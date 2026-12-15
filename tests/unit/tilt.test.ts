import { describe, expect, test } from "vitest";
import { tiltFor } from "../../src/lib/tilt";

describe("tiltFor", () => {
  test("index 0..20 모두 -2..2 범위", () => {
    for (let i = 0; i <= 20; i++) {
      const v = tiltFor(i);
      expect(v).toBeGreaterThanOrEqual(-2);
      expect(v).toBeLessThanOrEqual(2);
    }
  });

  test("같은 index면 같은 값", () => {
    expect(tiltFor(3)).toBe(tiltFor(3));
  });

  test("인접 index끼리 부호가 다르다", () => {
    expect(Math.sign(tiltFor(0))).not.toBe(Math.sign(tiltFor(1)));
    for (let i = 0; i < 20; i++) {
      expect(Math.sign(tiltFor(i)) * Math.sign(tiltFor(i + 1))).toBe(-1);
    }
  });
});
