import { modelFor } from "../core/machine-models/index.js";
import { drawModel } from "./machine-model.js";
// How each sort of machine in a line hall is drawn, from its design
// footprint (core/machine-footprints.js): enough form to read the line, not
// the machine's mechanism, which is still to come.

export const PALETTE = Object.freeze({
  floor: "#b9c1bb",
  wall: "#d6ded7",
  plinth: "#3d4b50",
  steel: "#8f9d9f",
  rail: "#48616b",
  plaque: "#2c4853",
});
// The painted body of each sort of machine: makers' cream, green and blue.
const BODY = {
  "ring-frame": "#d8dccf",
  "speed-frame": "#d8dccf",
  "spinning-frame": "#d8dccf",
  twister: "#cfd7cf",
  winder: "#c9d6dc",
  rotor: "#d3d9d4",
  card: "#cfd6c6",
  comber: "#cfd6c6",
  "draw-frame": "#cfd6c6",
  loom: "#5f8a84",
  stenter: "#a9b6b8",
  range: "#a9b6b8",
  finishing: "#a9b6b8",
  extrusion: "#b4b9ae",
  "circular-knit": "#c3ccd2",
  "flat-knit": "#c3ccd2",
  "warp-knit": "#c3ccd2",
  warper: "#cdd3c8",
};
// The drawn pitch of packages along a frame and of a range's chambers, in
// metres. Design values for the picture, not the machine.
const SPINDLE_PITCH = 0.42,
  CHAMBER = 3;
// Accent panels: drive heads and control cabinets.
const HEAD = "#4f7f91";
const FRAMES = new Set([
  "ring-frame",
  "speed-frame",
  "spinning-frame",
  "twister",
  "winder",
  "rotor",
]);
const LONG = new Set([
  "stenter",
  "conveyor-dryer",
  "range",
  "finishing",
  "extrusion",
  "warper",
]);
const ROUND = new Set([
  "circular-knit",
  "tank",
  "treatment",
  "washer",
  "vessel-dyer",
]);

// One machine, drawn along its own length; `put` maps the machine's
// along-and-across offsets into the hall.
export function machine(batch, fine, g, item) {
  // A kind with a model of its own is drawn as the machine it is.
  const model = modelFor(g.name);
  if (model) return drawModel(fine, model, item, 0, g.items?.length);
  const along = item.along === "x",
    { length: L, width: W, height: Hm } = g,
    body = BODY[g.kind] ?? "#bfc8c3";
  const put = (a, y, c, l, h, w, color, surface = "enamel") =>
    along
      ? batch.box(item.x + a, y, item.z + c, l, h, w, color, surface)
      : batch.box(item.x + c, y, item.z + a, w, h, l, color, surface);
  put(0, 0.08, 0, L, 0.16, W, PALETTE.plinth, "metal");
  if (ROUND.has(g.kind)) {
    const r = Math.min(L, W);
    batch.cyl(item.x, 0.16 + Hm / 2, item.z, r, Hm, r, body, "metal");
    put(L / 2 - 0.3, 0.8, W / 2 + 0.12, 0.5, 1.2, 0.24, HEAD);
    return;
  }
  if (FRAMES.has(g.kind)) {
    // A long frame: the drafting body, a creel along the top, and the drive
    // head at one end and the tail at the other.
    put(0, 0.16 + 0.55, 0, L - 3, 1.1, W * 0.86, body);
    put(0, Hm - 0.08, 0, L - 3, 0.1, W * 0.5, PALETTE.rail, "metal");
    // Down each side: the spindle rail, a row of yarn packages on it, and
    // the roving bobbins hanging in the creel above. Drawn at a wider pitch
    // than the real spindle gauge, which no screen would resolve.
    const at = (a, c) =>
      along ? [item.x + a, item.z + c] : [item.x + c, item.z + a];
    for (const side of [-1, 1]) {
      put(0, 0.62, side * W * 0.45, L - 3.2, 0.09, 0.08, PALETTE.rail, "metal");
      for (let a = -L / 2 + 2; a < L / 2 - 1.6; a += SPINDLE_PITCH) {
        const [x, z] = at(a, side * W * 0.47);
        fine.cyl(x, 0.86, z, 0.05, 0.38, 0.05, "#efe9d8", "textile");
        const [cx, cz] = at(a, side * W * 0.2);
        fine.cyl(cx, Hm - 0.36, cz, 0.13, 0.42, 0.13, "#e7dfc6", "textile");
      }
    }
    for (let a = -L / 2 + 2; a <= L / 2 - 2; a += 4)
      put(a, (Hm + 1.2) / 2, 0, 0.08, Hm - 1.2, 0.08, PALETTE.steel, "metal");
    put(-L / 2 + 0.9, 0.16 + Hm / 2, 0, 1.8, Hm, W, HEAD);
    put(L / 2 - 0.6, 0.16 + 0.7, 0, 1.2, 1.4, W, body);
    return;
  }
  if (LONG.has(g.kind)) {
    // A range: the housed section with its chamber joints and exhaust
    // stacks, entry and exit frames, and cloth running in at the entry.
    const housing = L - 4;
    put(0, 0.16 + Hm * 0.45, 0, housing, Hm * 0.9, W, body);
    for (let a = -housing / 2 + CHAMBER; a < housing / 2 - 0.5; a += CHAMBER)
      put(
        a,
        0.16 + Hm * 0.45,
        0,
        0.08,
        Hm * 0.92,
        W + 0.04,
        PALETTE.rail,
        "metal",
      );
    // Each chamber's inspection door, on both sides.
    for (let a = -housing / 2 + CHAMBER / 2; a < housing / 2; a += CHAMBER)
      for (const side of [-1, 1])
        put(
          a,
          0.16 + Hm * 0.4,
          side * (W / 2 + 0.03),
          CHAMBER * 0.55,
          Hm * 0.55,
          0.04,
          "#8a9aa0",
          "metal",
        );
    for (
      let a = -housing / 2 + CHAMBER / 2;
      a < housing / 2;
      a += 2 * CHAMBER
    ) {
      const [x, z] = along ? [item.x + a, item.z] : [item.x, item.z + a];
      batch.cyl(
        x,
        0.16 + Hm * 0.9 + 0.45,
        z,
        0.5,
        0.9,
        0.5,
        PALETTE.steel,
        "metal",
      );
    }
    for (const end of [-1, 1])
      put(
        end * (L / 2 - 1),
        0.16 + Hm / 2,
        0,
        2,
        Hm,
        W * 0.8,
        PALETTE.steel,
        "metal",
      );
    put(-L / 2 + 1.2, 1.15, 0, 2.2, 0.03, W * 0.7, "#e9e3d2", "textile");
    put(-L / 2 + 2.4, 0.9, W / 2 + 0.2, 0.8, 1.6, 0.3, HEAD);
    return;
  }
  if (g.kind === "loom") {
    // A loom: frame, warp beam behind, cloth roll in front, and the
    // breast-high top rail.
    put(0, 0.16 + 0.5, 0, L, 1.0, W * 0.6, body);
    put(0, 0.75, -W / 2 + 0.25, L * 0.92, 0.5, 0.5, "#cbbf9f");
    put(0, 0.85, W / 2 - 0.2, L * 0.9, 0.3, 0.3, "#e8e2cf");
    put(0, Hm - 0.1, 0, L, 0.12, 0.14, PALETTE.rail, "metal");
    put(L / 2 - 0.3, 0.16 + Hm / 2, 0, 0.5, Hm, W * 0.6, HEAD);
    return;
  }
  put(0, 0.16 + Hm * 0.42, 0, L, Hm * 0.84, W, body);
  put(L / 2 - 0.35, 0.16 + Hm * 0.5, W / 2 - 0.2, 0.5, Hm * 0.5, 0.35, HEAD);
}
