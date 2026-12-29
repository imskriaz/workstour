import * as T from "three";
import { JUTE_WALL_DEPTH } from "../core/building-forms.js";
import { SHELL, STOREY_HEIGHT as H } from "../core/world.js";
import { Batch } from "./render-kit.js";

const brick = "#855d4f",
  post = "#c9c0af",
  plinth = "#748e90",
  sheet = "#ccc9b9",
  galv = "#687c7c",
  glass = "#486268",
  steel = "#684b43",
  roof = "#8f6759";

// Design dimensions in metres. The facades follow the navigation envelope.
const width = SHELL.hallHalfWidth,
  depth = SHELL.hallHalfDepth,
  frontGap = 1.7,
  eaveWidth = SHELL.halfWidth * 2;

export const openJuteRoof = (division) =>
  division?.style === "jute-weaving" || division?.style === "jute-workshop";

function wallBay(batch, at, from, to, y, style, detailed) {
  const middle = (from + to) / 2,
    length = to - from,
    office = style === "office",
    service = style === "jute-services",
    upperTone = office ? post : sheet,
    upper = office ? "concrete" : "metal";

  at(middle, y + 0.22, length, 0.44, JUTE_WALL_DEPTH, plinth, "concrete");
  at(middle, y + 0.82, length, 0.76, JUTE_WALL_DEPTH, brick, "brick");
  at(middle, y + 4.06, length, 2.68, 0.26, upperTone, upper);
  if (detailed && !office)
    for (let v = from + 0.31; v < to - 0.25; v += 0.43)
      at(v, y + 4.06, 0.055, 2.68, 0.304, sheet, "metal");

  at(
    middle,
    y + 1.96,
    length,
    1.52,
    0.24,
    office ? post : brick,
    office ? "concrete" : "brick",
  );
  if (!service) {
    const window = length * (office ? 0.67 : 0.83);
    at(middle, y + 1.96, window + 0.08, 1.44, 0.29, galv, "metal");
    at(middle, y + 1.96, window, 1.31, 0.31, glass, "glazing");
    if (detailed) at(middle, y + 1.96, 0.055, 1.37, 0.33, galv, "metal");
  }
  if (!office) {
    const opening = length * (service ? 0.76 : 0.58);
    at(middle, y + 3.77, opening, 0.96, 0.33, galv, "metal");
    // The silhouettes and ventilation bands remain at both detail distances.
    for (let i = 0; i < 5; i++)
      at(
        middle,
        y + 3.39 + i * 0.19,
        opening - 0.1,
        0.06,
        0.39,
        "#afbab4",
        "metal",
      );
  }
  at(from + 0.16, y + H / 2, 0.3, H, 0.34, post, "concrete");
  at(to - 0.16, y + H / 2, 0.3, H, 0.34, post, "concrete");
}

export function juteFacade(batch, division, count, detailed = true) {
  const panelled = (fixed, side, lo, hi, columns, y, style) => {
    const pitch = (hi - lo) / columns;
    const at = (v, h, w, ht, d, c, s) =>
      side
        ? batch.box(fixed, h, v, d, ht, w, c, s)
        : batch.box(v, h, fixed, w, ht, d, c, s);
    for (let i = 0; i < columns; i++)
      wallBay(
        batch,
        at,
        lo + i * pitch,
        lo + (i + 1) * pitch,
        y,
        style,
        detailed,
      );
  };
  for (let floor = 0; floor < count; floor++) {
    const y = floor * H,
      style =
        division.style === "jute-mixed" && floor === count - 1
          ? "office"
          : division.style;
    panelled(-depth, false, -width, width, 8, y, style);
    panelled(depth, false, -width, -frontGap, 4, y, style);
    panelled(depth, false, frontGap, width, 4, y, style);
    panelled(-width, true, -depth + 0.2, depth - 0.2, 5, y, style);
    panelled(width, true, -depth + 0.2, depth - 0.2, 5, y, style);
    // The lintel has the same opening as the card-controlled door below it.
    batch.box(0, y + 4.68, depth, 2 * frontGap, 1.44, 0.29, post, "concrete");
  }
}

function endFaces(group, sections) {
  const points = [];
  for (const { start, end, low, high, riseAtEnd } of sections)
    for (const x of [-width, width])
      points.push(x, low, start, x, low, end, x, high, riseAtEnd ? end : start);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  const ends = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: sheet,
      side: T.DoubleSide,
      roughness: 0.76,
    }),
  );
  ends.userData.owned = true;
  ends.castShadow = true;
  group.add(ends);
}

export function juteRoof(group, detailGroup, division, height) {
  const outer = new Batch(group);
  const raised = division.style === "jute-weaving",
    gabled = division.style === "jute-workshop",
    start = -SHELL.north,
    end = depth + 0.15,
    galleryEnd = 19.425;

  outer.box(
    0,
    height - 0.01,
    (end + galleryEnd) / 2,
    eaveWidth,
    0.31,
    galleryEnd - end,
    galv,
    "metal",
  );
  if (!raised && !gabled) {
    outer.box(
      0,
      height - 0.015,
      (start + end) / 2,
      eaveWidth,
      0.31,
      end - start,
      galv,
      "metal",
    );
    outer.flush();
    return;
  }

  // The workshop gable and the weaving daylight bays replace the hall slab.
  const details = new Batch(detailGroup);
  const bays = raised ? 4 : 2,
    pitch = (end - start) / bays,
    rise = raised ? 1.15 : 2.05,
    sections = [];
  for (let i = 0; i < bays; i++) {
    const north = start + i * pitch,
      south = north + pitch,
      riseAtEnd = raised || i === 0,
      a = height + (riseAtEnd ? 0 : rise),
      b = height + (riseAtEnd ? rise : 0),
      length = Math.hypot(pitch, rise),
      slope = Math.atan2(a - b, pitch);
    outer.box(
      0,
      (a + b) / 2,
      (north + south) / 2,
      eaveWidth,
      0.16,
      length,
      roof,
      "metal",
      slope,
    );
    for (let x = -width; x <= width; x += 1.1)
      outer.box(
        x,
        (a + b) / 2 + 0.089,
        (north + south) / 2,
        0.07,
        0.06,
        length,
        roof,
        "metal",
        slope,
      );
    sections.push({
      start: north,
      end: south,
      low: height,
      high: height + rise,
      riseAtEnd,
    });

    for (let x = -width; x <= width; x += width / 4) {
      const tieY = height - 0.71,
        frame = T.MathUtils.clamp(x, -width + 0.24, width - 0.24),
        tie = [frame, tieY, (north + south) / 2];
      details.beam(
        [frame, a - 0.08, north],
        [frame, b - 0.08, south],
        0.19,
        steel,
        "metal",
        "box",
      );
      details.beam(
        [frame, tieY, north],
        [frame, tieY, south],
        0.16,
        steel,
        "metal",
        "box",
      );
      details.beam([frame, a - 0.08, north], tie, 0.095, steel, "metal", "box");
      details.beam(tie, [frame, b - 0.08, south], 0.095, steel, "metal", "box");
    }
    if (raised) {
      // Clear raised clerestories admit the scene's daylight. Only steel casts a shadow here.
      const screen = new T.Mesh(
        new T.PlaneGeometry(2 * width, rise),
        new T.MeshPhysicalMaterial({
          color: "#d3e9e6",
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      );
      screen.position.set(0, height + rise / 2, south);
      screen.userData.owned = true;
      group.add(screen);
      for (let x = -width; x <= width; x += width / 4)
        outer.box(
          x,
          height + rise / 2,
          south,
          0.13,
          rise,
          0.18,
          steel,
          "metal",
        );
      for (const y of [height + 0.06, height + rise - 0.06])
        outer.box(0, y, south, eaveWidth, 0.17, 0.22, steel, "metal");
    }
  }
  endFaces(group, sections);
  outer.flush();
  details.flush();
  group.traverse((object) => object.layers.enable(1));
  detailGroup.traverse((object) => object.layers.enable(1));
}
