// Picture quality that fits the device. The server sends its picture settings
// and a quality mode; the browser reads what it can about the device and
// scales the settings to a tier. Nothing is switched off for a weak device:
// it is drawn smaller, nearer and with softer shadows.
//
// The thresholds and factors are design values, not measurements.
export const QUALITY_MODES = Object.freeze(["auto", "low", "medium", "high"]);

const TIERS = Object.freeze({
  // A phone or an old laptop: fewer pixels, small shadows, a nearer horizon.
  low: { pixelRatio: 1, shadowMap: 256, view: 0.8 },
  // What the server configured, unchanged.
  medium: null,
  // A machine with a graphics card: sharper, larger shadows, a farther horizon.
  high: { pixelRatio: 2, shadowMap: 1024, view: 1.2 },
});

// The tier for a device when the mode is automatic. `device` holds what the
// browser reports: memory in gigabytes and processor threads, either of
// which may be missing. Automatic never chooses "high": a browser cannot
// tell a graphics card from its memory, so the operator or the visitor
// chooses that.
export function tierFor(mode = "auto", device = {}) {
  if (!QUALITY_MODES.includes(mode))
    throw Error(
      `Quality must be one of ${QUALITY_MODES.join(", ")}; got "${mode}"`,
    );
  if (mode !== "auto") return mode;
  const { memory, threads } = device;
  return (memory !== undefined && memory <= 2) ||
    (threads !== undefined && threads <= 2)
    ? "low"
    : "medium";
}

// The picture settings to run with: the server's, scaled to the tier.
export function adaptRender(render, device = {}) {
  const tier = tierFor(render.quality ?? "auto", device),
    scale = TIERS[tier];
  if (!scale) return { ...render, tier };
  const lower = tier === "low",
    pick = lower ? Math.min : Math.max;
  const maxPixelRatio = pick(render.maxPixelRatio, scale.pixelRatio);
  return {
    ...render,
    tier,
    maxPixelRatio,
    minPixelRatio: Math.min(render.minPixelRatio, maxPixelRatio),
    shadowMapSize: pick(render.shadowMapSize, scale.shadowMap),
    viewDistance: render.viewDistance * scale.view,
  };
}
