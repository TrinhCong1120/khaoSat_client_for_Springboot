/**
 * Safe numeric helper functions that operate on unbounded arrays without using
 * the spread operator (e.g. Math.min(...arr)), preventing V8 call stack size exceeded errors
 * when array length exceeds function argument limits (> 65,536 items).
 */

export function safeMin(nums: readonly number[], defaultVal: number = 0): number {
  if (nums.length === 0) return defaultVal;
  let min = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const v = nums[i];
    if (v < min) min = v;
  }
  return min;
}

export function safeMax(nums: readonly number[], defaultVal: number = 0): number {
  if (nums.length === 0) return defaultVal;
  let max = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const v = nums[i];
    if (v > max) max = v;
  }
  return max;
}

export function safeMinNullable(nums: readonly number[]): number | null {
  if (nums.length === 0) return null;
  let min = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const v = nums[i];
    if (v < min) min = v;
  }
  return min;
}

export function safeMaxNullable(nums: readonly number[]): number | null {
  if (nums.length === 0) return null;
  let max = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const v = nums[i];
    if (v > max) max = v;
  }
  return max;
}

