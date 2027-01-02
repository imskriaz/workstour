// The river landing: the ghat's steps, the jetty with its gangway and
// pontoon, and the craft at it. Sizes come from core/river-landing.js.
import { Group } from "three";
import {
  bitts,
  drawLaunch,
  drawNouka,
  lifebuoys,
  tyres,
} from "./river-craft.js";
import { assembly, railing } from "./outdoor-kit.js";
import { parkRiver } from "../core/park-region.js";
import { RIVERSIDE } from "../core/river-landing.js";
import { Batch } from "./render-kit.js";

const TONE = Object.freeze({
  slab: "#bdb7aa",
  nosing: "#d6d0c2",
  wet: "#7f8171",
  weed: "#566049",
  kerb: "#a9a294",
  pile: "#8f8c83",
  rail: "#2f6ea0",
  steel: "#58666a",
  plate: "#6c7678",
  hull: "#23292c",
  boot: "#7e2d24",
  post: "#d9dfdc",
  roof: "#9fb0ad",
  stripe: "#e0b133",
  timber: "#8b6b46",
});
// A group whose +z points at the river, its origin on the centre line.
// `at(d)` is the place `d` metres from that line, on the campus side.
function shoreside(parent, name, at, heading) {
  const group = new Group(),
    [x, z] = at(0);
  group.name = name;
  group.position.set(x, 0, z);
  group.rotation.y = heading;
  parent.add(group);
  return group;
}
const waterside = (d) => [0, -d];
export const landingForms = {
  ghat(
    { parent },
    { at = waterside, heading = 0, ground = -0.22, waterY = -0.11 },
  ) {
    const { width, rise, riser, tread, landing } = RIVERSIDE.ghat,
      group = shoreside(parent, "Ghat steps", at, heading),
      batch = new Batch(group),
      back = -(parkRiver.width / 2 + parkRiver.bank),
      count = Math.round((rise - waterY) / riser) + 1,
      upper = Math.floor(count / 2),
      // Laid back from the water's edge, where the last step is awash.
      foot = -parkRiver.width / 2 + 0.5,
      top = foot - count * tread - landing;
    const slab = (y, z0, z1, tint) => {
      const low = ground - 0.1;
      batch.box(
        0,
        (y + low) / 2,
        (z0 + z1) / 2,
        width,
        y - low,
        z1 - z0,
        tint,
        "concrete",
      );
    };
    slab(rise, back, top, TONE.slab);
    // Joints between the cast bays of the platform.
    for (let x = -width / 2 + 2; x < width / 2; x += 2)
      batch.box(
        x,
        rise + 0.002,
        (back + top) / 2,
        0.025,
        0.006,
        top - back,
        "#8d8779",
        "concrete",
      );
    for (let z = back + 2; z < top; z += 2)
      batch.box(0, rise + 0.002, z, width, 0.006, 0.025, "#8d8779", "concrete");
    let z = top;
    for (let i = 1; i <= count; i++) {
      const y = rise - i * riser,
        deep = i === upper ? landing + tread : tread,
        wet = y < 0.12;
      slab(
        y,
        z - 0.02,
        z + deep,
        y < waterY + 0.1 ? TONE.weed : wet ? TONE.wet : TONE.slab,
      );
      batch.box(
        0,
        y - 0.03,
        z + deep - 0.03,
        width,
        0.07,
        0.07,
        wet ? TONE.wet : TONE.nosing,
        "concrete",
      );
      z += deep;
    }
    // Cheek walls step down with the flight, each part under its coping.
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + 0.22);
      for (const [z0, z1, y] of [
        [back, top + 0.2, rise + 0.42],
        [top + 0.2, top + upper * tread + landing, rise - upper * riser + 0.42],
        [top + upper * tread + landing, z + 0.1, waterY + 0.5],
      ]) {
        batch.box(
          x,
          (y + ground) / 2 - 0.05,
          (z0 + z1) / 2,
          0.38,
          y - ground + 0.1,
          z1 - z0,
          TONE.kerb,
          "concrete",
        );
        batch.box(
          x,
          y + 0.04,
          (z0 + z1) / 2,
          0.5,
          0.09,
          z1 - z0 + 0.06,
          TONE.nosing,
          "concrete",
        );
      }
      // Squat piers at the head of the flight.
      batch.box(x, rise + 0.38, top, 0.62, 0.9, 0.62, TONE.slab, "concrete");
      batch.box(x, rise + 0.87, top, 0.76, 0.1, 0.76, TONE.nosing, "concrete");
      batch.add(
        "cone",
        x,
        rise + 1.03,
        top,
        0.6,
        0.24,
        0.6,
        TONE.nosing,
        "concrete",
      );
      // Benches along the platform, and rings of rope at the water.
      batch.box(
        side * (width / 2 - 0.42),
        rise + 0.4,
        back + 3.4,
        0.46,
        0.09,
        4.6,
        TONE.nosing,
        "concrete",
      );
      for (const dz of [1.5, 3.4, 5.3])
        batch.box(
          side * (width / 2 - 0.42),
          rise + 0.18,
          back + dz,
          0.36,
          0.36,
          0.2,
          TONE.kerb,
          "concrete",
        );
      bitts(
        batch,
        side * (width / 2 - 1),
        rise - upper * riser,
        top + upper * tread + landing / 2,
      );
    }
    // Two handrails divide the flight for people going up and down.
    for (const x of [-width / 6, width / 6]) {
      const mid = [x, rise - upper * riser, top + upper * tread];
      railing(batch, [x, rise, top - 0.3], mid, {
        tint: TONE.steel,
        tall: 0.95,
      });
      railing(
        batch,
        [x, mid[1], mid[2] + landing - 0.2],
        [x, waterY + 0.1, z - 0.3],
        { tint: TONE.steel, tall: 0.95 },
      );
    }
    batch.flush();
  },
  jetty({ parent }, { at = waterside, heading = 0 }) {
    const { jetty, gangway, pontoon, rise, beside } = RIVERSIDE.ghat,
      root = shoreside(parent, "Jetty and pontoon", at, heading),
      shore = -(parkRiver.width / 2 + parkRiver.bank),
      hinge = -parkRiver.width / 2 + jetty - gangway.length,
      edge = hinge + gangway.length,
      deck = pontoon.freeboard - 0.11,
      head = rise + 0.06;
    fixedJetty(root, { x: beside, shore, hinge, width: gangway.width, head });
    gangwayForm(root, {
      x: beside,
      from: hinge,
      to: edge,
      width: gangway.width,
      head,
      deck,
    });
    pontoonForm(root, {
      x: 0,
      z: edge + pontoon.width / 2,
      deck,
      pontoon,
      entry: beside,
      gangway: gangway.width,
    });
  },
  // The vessels keep their own geometry, so they join the scene as groups
  // rather than as pieces of the caller's batch.
  launch({ parent }, { lx = 0, lz = 0, along = 0 }) {
    drawLaunch(
      afloat(parent, "Passenger launch", lx, lz, along),
      RIVERSIDE.launch,
    );
  },
  nouka({ parent }, { x = 0, z = 0, boat = RIVERSIDE.boats[0], along = 0 }) {
    drawNouka(afloat(parent, "Country boat", x, z, along), boat);
  },
};
function afloat(parent, name, x, z, along) {
  const group = new Group();
  group.name = name;
  group.position.set(x, 0, z);
  group.rotation.y = along;
  parent.add(group);
  return group;
}

// A concrete deck on pairs of driven piles, with a kerb and railings.
function fixedJetty(root, { x, shore, hinge, width, head }) {
  const { group, batch } = assembly(root, "Fixed jetty", 0),
    long = hinge - shore;
  for (let z = shore + 1.5; z < hinge; z += 4) {
    for (const side of [-1, 1]) {
      batch.cyl(
        x + side * (width / 2 - 0.35),
        head / 2 - 1.35,
        z,
        0.38,
        head + 2.1,
        0.38,
        TONE.pile,
        "concrete",
      );
      // The tide line on each pile.
      batch.cyl(
        x + side * (width / 2 - 0.35),
        0,
        z,
        0.39,
        0.34,
        0.39,
        TONE.weed,
        "concrete",
      );
    }
    batch.box(x, head - 0.48, z, width + 0.25, 0.4, 0.5, TONE.pile, "concrete");
  }
  const bays = Math.round(long / 2);
  for (let i = 0; i < bays; i++)
    batch.box(
      x,
      head - 0.14,
      shore + ((i + 0.5) * long) / bays,
      width,
      0.28,
      long / bays - 0.03,
      TONE.slab,
      "concrete",
    );
  for (const side of [-1, 1]) {
    const px = x + side * (width / 2 - 0.1);
    batch.box(
      px,
      head + 0.08,
      (shore + hinge) / 2,
      0.2,
      0.18,
      long,
      TONE.kerb,
      "concrete",
    );
    railing(
      batch,
      [px, head + 0.15, shore + 0.1],
      [px, head + 0.15, hinge - 0.1],
    );
  }
  batch.flush();
  group.userData.explodeDir = [0, 0, -3];
}
// Steel lattice sides carry the gangway; it turns on a hinge ashore and
// rides on rollers over the pontoon as the river rises and falls.
function gangwayForm(root, { x, from, to, width, head, deck }) {
  const { batch } = assembly(root, "Gangway", 3),
    reach = to + 0.9,
    long = reach - from,
    y = (z) => head + ((deck + 0.16 - head) * (z - from)) / long,
    tilt = Math.atan2(head - deck - 0.16, long),
    panels = 8,
    tall = 1.1;
  batch.box(
    x,
    (y(from) + y(reach)) / 2 - 0.03,
    (from + reach) / 2,
    width,
    0.05,
    long,
    TONE.plate,
    "metal",
    tilt,
  );
  // Cleats across the plate give a foothold when it slopes.
  for (let z = from + 0.4; z < reach; z += 0.45)
    batch.box(
      x,
      y(z) + 0.01,
      z,
      width - 0.3,
      0.03,
      0.05,
      TONE.steel,
      "metal",
      tilt,
    );
  for (const side of [-1, 1]) {
    const px = x + (side * width) / 2,
      point = (i, h) => {
        const z = from + (long * i) / panels;
        return [px, y(z) + h, z];
      };
    for (const h of [-0.06, tall])
      batch.beam(point(0, h), point(panels, h), 0.1, TONE.rail);
    batch.beam(point(0, 0.55), point(panels, 0.55), 0.045, TONE.post);
    for (let i = 0; i <= panels; i++) {
      batch.beam(point(i, -0.06), point(i, tall), 0.075, TONE.rail);
      if (i < panels)
        batch.beam(
          point(i, i % 2 ? tall : -0.06),
          point(i + 1, i % 2 ? -0.06 : tall),
          0.055,
          TONE.rail,
        );
    }
    batch.cyl(
      px,
      y(from) - 0.06,
      from,
      0.2,
      0.3,
      0.2,
      TONE.steel,
      "metal",
      0,
      0,
      Math.PI / 2,
    );
    batch.cyl(
      px,
      deck + 0.1,
      reach - 0.1,
      0.2,
      0.3,
      0.2,
      TONE.steel,
      "metal",
      0,
      0,
      Math.PI / 2,
    );
  }
  batch.flush();
}
// A flat steel pontoon with a roofed waiting deck, held by four piles.
function pontoonForm(root, { x, z, deck, pontoon, entry, gangway }) {
  const { length: long, width } = pontoon,
    half = long / 2,
    hull = assembly(root, "Pontoon hull", -2);
  const plate = (y, h, grow, tint) =>
    hull.batch.box(x, y, z, long + grow, h, width + grow, tint, "metal");
  plate(deck - 0.3, 0.5, 0, TONE.hull);
  plate(deck - 1.05, 1, -0.02, TONE.boot);
  plate(deck - 0.03, 0.06, 0.06, TONE.plate);
  // The rubbing edge in warning colours, where people step aboard.
  for (const side of [-1, 1])
    for (let i = 0; i < 36; i++)
      hull.batch.box(
        x - half + (i + 0.5) * (long / 36),
        deck - 0.1,
        z + side * (width / 2 + 0.05),
        long / 36,
        0.17,
        0.1,
        i % 2 ? TONE.stripe : "#22282b",
      );
  for (let px = -half + 2.2; px < half; px += 5.35)
    for (const side of [-1, 1])
      bitts(hull.batch, x + px, deck, z + side * (width / 2 - 0.45), "x");
  for (const px of [-half * 0.6, half * 0.6]) {
    hull.batch.cyl(x + px, deck + 0.04, z, 0.7, 0.08, 0.7, TONE.steel, "metal");
    hull.batch.beam(
      [x + px - 0.2, deck + 0.1, z],
      [x + px + 0.2, deck + 0.1, z],
      0.04,
      TONE.post,
    );
  }
  // Guide piles in collars at the corners hold it against the stream.
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const px = x + end * (half - 3),
        pz = z + side * (width / 2 + 0.42);
      if (side > 0) continue;
      hull.batch.cyl(px, 0.6, pz, 0.5, 5.2, 0.5, TONE.pile, "metal");
      hull.batch.add("cone", px, 3.35, pz, 0.5, 0.3, 0.5, TONE.stripe, "metal");
      hull.batch.box(px, deck - 0.08, pz, 0.8, 0.14, 0.9, TONE.steel, "metal");
    }
  const hung = [];
  for (let px = -half + 1.6; px < half; px += 2.6)
    hung.push([x + px, deck - 0.45, z + width / 2 + 0.14, 0]);
  tyres(hull.group, hung);
  hull.batch.flush();

  const shelter = assembly(root, "Waiting shelter", 4),
    b = shelter.batch,
    bays = 6,
    cover = long * 0.72,
    depth = width * 0.62,
    eaves = 2.75,
    ridge = 0.75;
  for (let i = 0; i <= bays; i++) {
    const px = x - cover / 2 + (cover * i) / bays;
    for (const side of [-1, 1]) {
      const pz = z + (side * depth) / 2;
      b.beam([px, deck, pz], [px, deck + eaves, pz], 0.13, TONE.post);
      b.box(px, deck + 0.04, pz, 0.34, 0.06, 0.34, TONE.steel, "metal");
      b.beam(
        [px, deck + eaves, pz],
        [px, deck + eaves + ridge, z],
        0.09,
        TONE.post,
      );
      // Knee braces under the rafters.
      b.beam(
        [px, deck + eaves - 0.6, pz],
        [px, deck + eaves + 0.16, pz - side * 0.62],
        0.06,
        TONE.post,
      );
    }
    b.beam(
      [px, deck + eaves, z - depth / 2],
      [px, deck + eaves, z + depth / 2],
      0.07,
      TONE.post,
    );
  }
  // Ribbed roof sheets on both slopes, with their ridge cap and gutters.
  const run = Math.hypot(depth / 2 + 0.55, ridge),
    slope = Math.atan2(ridge, depth / 2);
  for (const side of [-1, 1]) {
    const mid = [
      x,
      deck + eaves + ridge / 2 + 0.02,
      z + side * (depth / 4 + 0.16),
    ];
    b.box(...mid, cover + 1.4, 0.03, run, TONE.roof, "metal", side * slope);
    for (let px = -cover / 2 - 0.6; px <= cover / 2 + 0.6; px += 0.6)
      b.box(
        x + px,
        mid[1] + 0.03,
        mid[2],
        0.07,
        0.04,
        run,
        "#b9c7c4",
        "metal",
        side * slope,
      );
    b.box(
      x,
      deck + eaves - 0.16,
      z + side * (depth / 2 + 0.5),
      cover + 1.4,
      0.13,
      0.13,
      TONE.steel,
      "metal",
    );
  }
  b.box(
    x,
    deck + eaves + ridge + 0.05,
    z,
    cover + 1.4,
    0.06,
    0.34,
    TONE.rail,
    "metal",
  );
  // Benches back to back down the middle, and lights under the ridge.
  for (let i = 0; i < bays; i++) {
    const px = x - cover / 2 + (cover * (i + 0.5)) / bays;
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++)
        b.box(
          px,
          deck + 0.46,
          z + side * (0.2 + k * 0.14),
          2.7,
          0.035,
          0.11,
          TONE.timber,
          "concrete",
        );
    for (let k = 0; k < 3; k++)
      b.box(
        px,
        deck + 0.62 + k * 0.14,
        z,
        2.7,
        0.1,
        0.035,
        TONE.timber,
        "concrete",
      );
    for (const dx of [-1.1, 1.1])
      b.box(px + dx, deck + 0.23, z, 0.06, 0.44, 0.9, TONE.steel, "metal");
    b.box(px, deck + eaves - 0.05, z, 1.2, 0.07, 0.12, "#f4f1de");
  }
  b.flush();
  lifebuoys(
    shelter.group,
    [0, 2, 4, 6].map((i) => [
      x - cover / 2 + (cover * i) / bays,
      deck + 1.45,
      z + depth / 2 + 0.16,
      0,
    ]),
  );

  // Rails along the shore side, open where the gangway lands.
  const rails = assembly(root, "Railings", 2),
    zr = z - width / 2 + 0.2,
    gap = gangway / 2 + 0.35;
  for (const [a, c] of [
    [-half + 0.2, entry - gap - x],
    [entry + gap - x, half - 0.2],
  ])
    railing(rails.batch, [x + a, deck, zr], [x + c, deck, zr], {
      tint: TONE.post,
    });
  for (const end of [-1, 1])
    railing(
      rails.batch,
      [x + end * (half - 0.2), deck, zr],
      [x + end * (half - 0.2), deck, z + width / 2 - 1.2],
      { tint: TONE.post },
    );
  rails.batch.flush();
}
