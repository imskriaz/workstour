// Small numeric helpers used across the park. One definition each.

export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

// Smooth a normalized motion with zero speed at either end.
export function ease(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// A point `t` of the way from a to b.
export const mix = (a, b, t) => a + (b - a) * t;

// The shortest signed turn from one heading to another, in radians (-π to π).
export const angleDelta = (from, to) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

// A heading `t` of the way from a to b, turning the short way round.
export const turnToward = (a, b, t) => a + angleDelta(a, b) * t;

// Whole numbers from first to last, both included.
export const range = (first, last) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

// A number as at least two digits: 7 becomes "07".
export const two = (n) => String(n).padStart(2, "0");
