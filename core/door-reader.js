import { SHELL } from "./world.js";

// Installation dimensions shared by the scene and browser audits. These are
// design values until an installed drawing or site measurement replaces them.
export const READER = Object.freeze({
  width: 0.084,
  height: 0.122,
  depth: 0.024,
  mount: 1.2,
  reach: 0.62,
  answer: 1.6,
  light: Object.freeze({
    idle: "#2b6cb0",
    granted: "#3fbf6a",
    refused: "#d6402b",
  }),
});

export const TAP = Object.freeze({ out: 0.4, hold: 0.32, back: 0.3 });

export const DOOR_READER = Object.freeze({
  x: 1.82,
  z: SHELL.hallHalfDepth + 0.25,
  juteZ: SHELL.hallHalfDepth + 0.31,
  standX: 1.32,
  standZ: 13.6,
});

export function readerFace({ jute = false, y = 0 } = {}) {
  return [
    DOOR_READER.x,
    y + READER.mount,
    (jute ? DOOR_READER.juteZ : DOOR_READER.z) + READER.depth / 2,
  ];
}
