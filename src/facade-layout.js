import {
  buildingMaterials,
  FACADE_ENTRY_HALF_WIDTH,
} from "../core/building-forms.js";

// Design dimensions. Both elevations leave the entrance and its sliding
// pocket blank. Bay width adapts to the actual production hall span.
export function windowBand(skin, low, high) {
  const { size, window } = buildingMaterials[skin];
  const count = Math.max(1, Math.round((high - low) / size)),
    pitch = (high - low) / count;
  return {
    count,
    pitch,
    opening: pitch * window,
    bottom: skin === "service" ? 3.62 : skin === "glass" ? 1 : 1.55,
    top: skin === "service" ? 4.65 : skin === "screen" ? 4.68 : 3.68,
  };
}

export function frontWindows({ skin, hall }, insideTrack) {
  const spans = [];
  for (const sign of [-1, 1]) {
    const inner = FACADE_ENTRY_HALF_WIDTH;
    const { pitch, count, opening, bottom, top } = windowBand(
      skin,
      inner,
      sign < 0 ? -hall.x0 : hall.x1,
    );
    for (let i = insideTrack ? 1 : 0; i < count; i++) {
      const center = sign * (inner + (i + 0.5) * pitch);
      spans.push({
        x: center - opening / 2,
        end: center + opening / 2,
        bottom,
        top,
      });
    }
  }
  return spans;
}
