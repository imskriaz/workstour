// A repeatable run of numbers from 0 to 1, for scenery that must come out the
// same each time it is built.
export function scatter(seed) {
  let state = (Math.imul(seed | 0, 2654435761) ^ 0x5bd1e995) >>> 0;
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}
