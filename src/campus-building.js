import { drawOutdoor } from "./outdoor-forms.js";
import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { STOREY_HEIGHT as H } from "../core/world.js";
import { Batch } from "./render-kit.js";
import { roofLayout } from "./roof-layout.js";
import { windowBand } from "./facade-layout.js";

// Design dimensions matching the existing exterior stair, rails and
// crossovers. Carry the stringers and flights into the distant view.
export function stairFrame(box, storeys, detailed) {
  const span = 12,
    run = Math.hypot(span, H),
    slope = Math.atan2(H, span);
  for (let level = 0; level < storeys - 1; level++) {
    const y = level * H;
    for (const z of [19.18, 23.65]) {
      box(
        -12,
        y + H / 2 - 0.19,
        z,
        run,
        0.34,
        0.14,
        "#48616b",
        "metal",
        0,
        0,
        slope,
      );
      if (detailed) {
        box(
          -12,
          y + H / 2 + 0.53,
          z,
          run,
          0.066,
          0.068,
          "#627880",
          "metal",
          0,
          0,
          slope,
        );
      } else
        box(
          -12,
          y + H / 2 + 1.04,
          z,
          run,
          0.1,
          0.1,
          "#48616b",
          "metal",
          0,
          0,
          slope,
        );
    }
    if (!detailed) {
      box(
        -12,
        y + H / 2 - 0.09,
        21.4,
        run,
        0.2,
        4.65,
        "#bdc5bf",
        "concrete",
        0,
        0,
        slope,
      );
    }
  }
}

import {
  buildingMaterials as palettes,
  FACADE_ENTRY_HALF_WIDTH,
  FACADE_PLINTH,
  roofSections,
} from "../core/building-forms.js";

export const FACADE_WALL_DEPTH = 0.18;
// D01 design dimensions. A full pier frames each side of the covered entry.
const ARRIVAL_BAY = Object.freeze({
  plaster: "#dfd1b9",
  brick: "#ae7660",
  brickWidth: 0.68,
});

export function processFacade(
  batch,
  form,
  storeys,
  detailed,
  insideTrack = false,
) {
  const { skin, hall } = form;
  const { wall, lower, frame } = palettes[skin];
  const siding =
    skin === "brick"
      ? "brick"
      : skin === "sheet" || skin === "service"
        ? "decking"
        : "concrete";
  const screened = skin === "screen",
    louvred = skin === "service",
    glazed = skin === "glass";
  function side(edge, low, high, axis, y, arrivalSide = 0) {
    const { count, pitch, opening, bottom, top } = windowBand(skin, low, high);
    // Design dimensions. Project trim outwards only so it cannot enter
    // the hall or the sliding door pocket behind the arrival piers.
    const normal = Math.sign(edge);
    const panel = (a, cy, span, h, depth, color, surface, offset = 0) =>
      axis === "x"
        ? batch.box(
            a,
            cy,
            edge + normal * offset,
            span,
            h,
            depth,
            color,
            surface,
          )
        : batch.box(
            edge + normal * offset,
            cy,
            a,
            depth,
            h,
            span,
            color,
            surface,
          );
    const wallSpan = (start, end, bottom, top, color, surface) =>
      panel(
        (start + end) / 2,
        y + (bottom + top) / 2,
        Math.abs(end - start),
        top - bottom,
        FACADE_WALL_DEPTH,
        color,
        surface,
      );
    const arrivalBay = arrivalSide < 0 ? count - 1 : arrivalSide ? 0 : -1;
    if (arrivalSide) {
      const inner = arrivalSide < 0 ? high : low,
        outer = inner + arrivalSide * pitch,
        brickStart = outer - arrivalSide * ARRIVAL_BAY.brickWidth,
        plinth = FACADE_PLINTH.height;
      wallSpan(arrivalSide < 0 ? low : high, outer, 0, H, wall, siding);
      wallSpan(inner, brickStart, plinth, H, ARRIVAL_BAY.plaster, "concrete");
      wallSpan(brickStart, outer, plinth, H, ARRIVAL_BAY.brick, "pier-brick");
    } else wallSpan(low, high, 0, H, wall, siding);
    panel(
      (low + high) / 2,
      y + FACADE_PLINTH.height / 2,
      high - low,
      FACADE_PLINTH.height,
      FACADE_PLINTH.depth,
      lower,
      "concrete",
    );
    for (let i = 0; i < count; i++) {
      if (i === arrivalBay) continue;
      const center = low + (i + 0.5) * pitch;
      const front = axis === "x" && edge === hall.z1;
      const nextToDoor =
        front && Math.abs(center) < FACADE_ENTRY_HALF_WIDTH + pitch;
      const pier = glazed ? 0.19 : 0.32;
      if (i > 0 && i - 1 !== arrivalBay)
        panel(
          center - pitch / 2,
          y + H / 2,
          pier,
          H - 0.12,
          0.14,
          "#d6cfc0",
          "concrete",
          0.15,
        );
      panel(
        center,
        y + (bottom + top) / 2,
        opening,
        top - bottom,
        0.26,
        louvred ? "#486166" : i % 3 === 0 ? "#84adba" : "#759aa8",
        louvred ? "metal" : "glazing",
      );
      const shade = nextToDoor ? 0.17 : 0.56;
      panel(
        center,
        y + top,
        opening + 0.22,
        0.14,
        shade,
        frame,
        "concrete",
        0.099 + shade / 2,
      );
      panel(
        center,
        y + bottom,
        opening + 0.17,
        0.115,
        0.22,
        "#c3beb1",
        "concrete",
        0.19,
      );
      if (detailed) {
        for (const sign of [-1, 1])
          panel(
            center + (sign * (opening + 0.055)) / 2,
            y + (bottom + top) / 2,
            0.085,
            top - bottom - 0.1,
            0.11,
            "#68797a",
            "metal",
            0.144,
          );
      }
      if (screened || louvred || skin === "fins") {
        const bars = screened ? 7 : louvred ? 5 : 3;
        for (let n = 0; n < bars; n++) {
          const u = (n + 0.5) / bars;
          if (louvred)
            panel(
              center,
              y + bottom + (top - bottom) * u,
              opening,
              0.065,
              0.34,
              frame,
              "metal",
            );
          else
            panel(
              center + opening * (u - 0.5),
              y + (bottom + top) / 2,
              screened ? 0.18 : 0.12,
              top - bottom,
              nextToDoor ? 0.16 : 0.28,
              frame,
              "concrete",
              nextToDoor ? 0.185 : 0.246,
            );
        }
      } else if (detailed) {
        panel(
          center,
          y + (bottom + top) / 2,
          0.085,
          top - bottom,
          0.29,
          frame,
          "metal",
        );
        if (glazed)
          panel(
            center,
            y + (bottom + top) / 2,
            opening,
            0.081,
            0.28,
            frame,
            "metal",
          );
      }
    }
    const mid = (low + high) / 2;
    panel(
      mid,
      y + H - 0.21,
      high - low,
      0.26,
      0.16,
      "#c4c4b9",
      "concrete",
      0.151,
    );
    if (axis === "x") {
      const corner = low < 0 ? low + 0.21 : high - 0.21;
      panel(corner, y + H / 2, 0.155, H, 0.16, "#586c70", "metal", 0.313);
      for (const h of [0.64, H - 0.52])
        panel(corner, y + h, 0.21, 0.09, 0.28, "#a6b2aa", "metal", 0.272);
    }
  }
  for (let level = 0; level < storeys; level++) {
    const y = level * H;
    side(hall.z0, hall.x0, hall.x1, "x", y);
    side(
      hall.z1,
      hall.x0,
      -FACADE_ENTRY_HALF_WIDTH,
      "x",
      y,
      insideTrack ? -1 : 0,
    );
    side(
      hall.z1,
      FACADE_ENTRY_HALF_WIDTH,
      hall.x1,
      "x",
      y,
      insideTrack ? 1 : 0,
    );
    // Cover the coincident ends of the wall and plinth exposed when the
    // leaf slides inside. The jamb sits clear of the moving panel.
    if (insideTrack) {
      for (const side of [-1, 1])
        batch.box(
          side * FACADE_ENTRY_HALF_WIDTH,
          y + 1.98,
          hall.z1,
          0.032,
          3.96,
          FACADE_PLINTH.depth + 0.02,
          frame,
          "metal",
        );
    }
    side(hall.x0, hall.z0 + 0.18, hall.z1 - 0.18, "z", y);
    side(hall.x1, hall.z0 + 0.18, hall.z1 - 0.18, "z", y);
    batch.box(
      0,
      y + 4.68,
      hall.z1,
      FACADE_ENTRY_HALF_WIDTH * 2,
      1.44,
      0.22,
      frame,
      siding,
    );
    // Keep clear of the sign, reader and guard. A folded drip edge
    // and underside strip make the covered threshold legible from the road.
    batch.box(0, y + 4.91, hall.z1 + 0.84, 8.46, 0.14, 1.5, "#33525c", "metal");
    batch.box(0, y + 4.86, hall.z1 + 1.56, 8.5, 0.16, 0.11, "#bb8751", "metal");
    if (detailed)
      for (const x of [-2.6, 0, 2.6])
        batch.box(x, y + 4.82, hall.z1 + 0.92, 1.58, 0.06, 0.17, "#f4e8c8");
  }
}

function mass(rect, low, high, batch, tint, surface) {
  const { x0, x1, z0, z1 } = rect;
  batch.box(
    (x0 + x1) / 2,
    (low + high) / 2,
    (z0 + z1) / 2,
    x1 - x0,
    high - low,
    z1 - z0,
    tint,
    surface,
  );
}

function pitchedRoof(group, form, y, tint, wall) {
  const { x0, x1, z0, z1 } = form.eave;
  const top = [],
    ends = [];
  const cap = (a, b, c, d) => ends.push(...a, ...b, ...c, ...a, ...c, ...d);
  if (form.roof === "hip") {
    const a = [x0, y, z0],
      b = [x1, y, z0],
      c = [x1, y, z1],
      d = [x0, y, z1];
    const middle = (z0 + z1) / 2,
      west = [x0 + 8, y + form.rise, middle],
      east = [x1 - 8, y + form.rise, middle];
    top.push(
      ...a,
      ...b,
      ...east,
      ...a,
      ...east,
      ...west,
      ...b,
      ...c,
      ...east,
      ...d,
      ...c,
      ...east,
      ...d,
      ...east,
      ...west,
      ...a,
      ...d,
      ...west,
    );
  } else {
    const sections = roofSections(form.roof, form.rise).map(([u, h]) => [
      z0 + u * (z1 - z0),
      y + h,
    ]);
    for (let i = 1; i < sections.length; i++) {
      const [a, ya] = sections[i - 1],
        [b, yb] = sections[i];
      const panel = [
        [x0, ya, a],
        [x1, ya, a],
        [x1, yb, b],
        [x0, yb, b],
      ];
      const [p, q, r, s] = panel;
      if (a === b) cap(...panel);
      else top.push(...p, ...q, ...r, ...p, ...r, ...s);
      for (const x of [form.hall.x0, form.hall.x1])
        cap([x, y, a], [x, ya, a], [x, yb, b], [x, y, b]);
    }
    for (const [z, edgeY] of [sections[0], sections.at(-1)])
      if (edgeY > y)
        cap([x0, y, z], [x1, y, z], [x1, edgeY, z], [x0, edgeY, z]);
  }
  for (const [points, color] of [
    [top, tint],
    [ends, wall],
  ]) {
    if (!points.length) continue;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    const mesh = new Mesh(
      geometry,
      new MeshStandardMaterial({ color, roughness: 0.83, side: DoubleSide }),
    );
    mesh.userData.owned = true;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
}

// Draw the silhouette once. Near and distant walls attach to the same roof.
export function processRoof(group, form, y, shared, overview = false) {
  const batch = shared ?? new Batch(group);
  const { equipment, raised } = roofLayout(form);
  const { wall, roof, frame } = palettes[form.skin];
  if (form.canopy)
    mass(form.canopy, y - 0.16, y + 0.09, batch, frame, "decking");
  mass(form.eave, y - 0.09, y + 0.1, batch, roof, "decking");
  if (form.roof === "flat") {
    for (const item of equipment)
      drawOutdoor(batch, item.kind, { ...item, y, overview });
    for (const z of [form.eave.z0 + 0.1, form.eave.z1 - 0.1])
      batch.box(
        0,
        y + form.rise / 2,
        z,
        form.eave.x1 - form.eave.x0,
        form.rise,
        0.2,
        wall,
        "concrete",
      );
    for (const x of [form.eave.x0 + 0.1, form.eave.x1 - 0.1])
      batch.box(
        x,
        y + form.rise / 2,
        (form.eave.z0 + form.eave.z1) / 2,
        0.2,
        form.rise,
        form.eave.z1 - form.eave.z0 - 0.4,
        wall,
        "concrete",
      );
  } else if (form.roof === "monitor" || form.roof === "stepped") {
    const monitor = form.roof === "monitor";
    mass(
      raised,
      y + 0.1,
      y + form.rise,
      batch,
      monitor ? frame : wall,
      monitor ? "metal" : "concrete",
    );
    mass(
      {
        x0: raised.x0 - 0.24,
        x1: raised.x1 + 0.24,
        z0: raised.z0 - 0.24,
        z1: raised.z1 + 0.24,
      },
      y + form.rise,
      y + form.rise + 0.13,
      batch,
      roof,
      "metal",
    );
    for (let x = raised.x0 + 1.25; x < raised.x1 - 0.5; x += 2.5)
      batch.box(
        x,
        y + form.rise * 0.56,
        raised.z1 + 0.058,
        2.1,
        form.rise * 0.51,
        0.12,
        "#536a70",
        "glazing",
      );
  } else pitchedRoof(group, form, y + 0.1, roof, wall);
  if (!shared) batch.flush();
}
