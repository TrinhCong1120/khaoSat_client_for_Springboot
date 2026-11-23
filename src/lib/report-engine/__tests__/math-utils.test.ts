import { describe, expect, it } from "vitest";
import {
  safeMin,
  safeMax,
  safeMinNullable,
  safeMaxNullable,
} from "../math-utils";

describe("math-utils (stack-safe numeric operations)", () => {
  it("handles empty arrays with fallback values", () => {
    expect(safeMin([])).toBe(0);
    expect(safeMin([], 10)).toBe(10);
    expect(safeMax([])).toBe(0);
    expect(safeMax([], -5)).toBe(-5);
    expect(safeMinNullable([])).toBeNull();
    expect(safeMaxNullable([])).toBeNull();
  });

  it("calculates min and max accurately on normal arrays", () => {
    const data = [4.5, -2.1, 10, 0, 99.9, -15];
    expect(safeMin(data)).toBe(-15);
    expect(safeMax(data)).toBe(99.9);
    expect(safeMinNullable(data)).toBe(-15);
    expect(safeMaxNullable(data)).toBe(99.9);
  });

  it("handles 150,000 elements without stack overflow or performance degradation", () => {
    const count = 150_000;
    const largeArr: number[] = new Array(count);
    for (let i = 0; i < count; i++) {
      largeArr[i] = i + 1;
    }
    // Set specific min and max
    largeArr[50_000] = -999;
    largeArr[75_000] = 999_999;

    // Verify safeMin and safeMax succeed seamlessly
    expect(safeMin(largeArr)).toBe(-999);
    expect(safeMax(largeArr)).toBe(999_999);
    expect(safeMinNullable(largeArr)).toBe(-999);
    expect(safeMaxNullable(largeArr)).toBe(999_999);
  });
});
