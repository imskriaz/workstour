import { clamp } from "../core/math.js";

// One reading of every wheel, trackpad and pinch, so the park, the maps and the
// object viewers all zoom at the same pace on any device.
export const ZOOM = {
  // How far one pixel of wheel travel zooms, as a power of e. A usual wheel
  // notch is 100 pixels: about a fifth closer.
  wheel: 0.0019,
  // A trackpad pinch arrives as a wheel with Ctrl held and far smaller steps.
  pinch: 0.011,
  // The most one event may ask for, so a flung wheel cannot jump to the limit.
  most: 0.45,
  // How quickly the view catches up with what was asked for (per second).
  settle: 16,
  // A pixel count for wheels that report lines.
  line: 16,
};

// How many times closer a wheel event asks the view to come: over 1 is closer.
export function wheelZoom({ deltaY, deltaMode, ctrlKey }, page = 800) {
  const pixels = deltaY * (deltaMode === 1 ? ZOOM.line : deltaMode ? page : 1);
  return Math.exp(
    clamp(-pixels * (ctrlKey ? ZOOM.pinch : ZOOM.wheel), -ZOOM.most, ZOOM.most),
  );
}

// The part of the way still to go that is covered in `dt` seconds. The same
// motion at 30, 60 or 120 frames a second.
export const settled = (dt) => 1 - Math.exp(-ZOOM.settle * dt);

// The speed of a finger over its last moments, for a view that runs on a little
// after it is let go. A finger that came to rest first leaves no speed.
export const GLIDE = { window: 90, fade: 5.5, least: 24, most: 3200 };
export function createGlide() {
  let track = [];
  return {
    start: () => (track = []),
    add(x, y, at) {
      track.push({ x, y, at });
      while (track.length > 2 && at - track[0].at > GLIDE.window) track.shift();
    },
    // Pixels per second, or null when there is nothing to run on with.
    end(at) {
      const recent = track.filter((point) => at - point.at <= GLIDE.window);
      track = [];
      if (recent.length < 2) return null;
      const a = recent[0],
        b = recent.at(-1),
        span = (b.at - a.at) / 1000;
      if (span < 0.008) return null;
      const x = (b.x - a.x) / span,
        y = (b.y - a.y) / span,
        speed = Math.hypot(x, y);
      if (speed < GLIDE.least * 4) return null;
      const held = Math.min(1, GLIDE.most / speed);
      return { x: x * held, y: y * held };
    },
  };
}
