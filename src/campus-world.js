import * as T from "three";
import { makeBody } from "./motion.js";
import { buildingFloorCodes, FLOORS, H, floorCode } from "../shared/campus.js";
import { GATEHOUSE } from "../core/world.js";
import { CAMPUS_ROAD } from "../core/yard-layout.js";
import { LINKS } from "../shared/process.js";
import { aabb, clamp } from "../shared/traversal.js";
import { angleDelta } from "../core/math.js";
import { DOOR_HOLD_REACH, DOOR_WALK_OPEN } from "../core/door-crossing.js";
import {
  closedEntrance,
  entranceTrack,
  trackClearance,
} from "../core/entrance-track.js";
import { FLOOR_VISIT_PURPOSE } from "../core/floor-entry-register.js";
import { cardFor } from "../core/identity.js";
import { READER, cardReader } from "./card-reader.js";
import { DOOR_READER } from "../core/door-reader.js";
import { Batch, solid, sign, label, text, disposeGroup } from "./render-kit.js";
import { directory } from "./directory.js";
import { facilities } from "./site-facilities.js";
import { gateKit } from "./gate-kit.js";
import { floorDoorGuard } from "./floor-door-guard.js";
import { doorPostFixtures } from "./door-post-fixtures.js";
import { cartLifts } from "./cart-lifts.js";
import {
  liftDoor,
  passengerStep,
  passengerBarriers,
} from "./passenger-lift.js";
import { perimeter } from "./perimeter.js";
import { yardRoles } from "../shared/workspaces.js";
import { yardPatrolPose, yardPatrols } from "../shared/yard-crew.js";
import {
  TRUCK,
  trafficStep,
  truckFleet,
  truckObstacle,
} from "../shared/traffic.js";
import { landscape, facade, deliveryTruck } from "./campus-exterior.js";
import { juteFacade, juteRoof, openJuteRoof } from "./jute-building.js";
import {
  FACADE_WALL_DEPTH,
  processFacade,
  processRoof,
} from "./campus-building.js";
import { lineHall } from "./line-hall.js";
import { regionalRoadsAround } from "./regional-roads.js";
import { riverside } from "./riverside.js";
import { HALL_SLAB, lineHallOf } from "../core/line-layout.js";
const iron = "#48616b",
  deck = "#bdc5bf",
  cream = "#d6ded7",
  dark = "#2c4853",
  amber = "#eabd5e";
// How far the mown ground reaches beyond the fence, and how the road
// furniture sits against the roads. Design values.
const APRON = Object.freeze({ side: 4.5, north: 9.5, south: 5.5 });

// The outdoor scene of one site: ground, roads, fence, gate, buildings,
// bridges, lifts, trucks and yard crew, all placed from the site's own data.
// Where a floor door's card reader is, from the building's own origin: on
// the jamb the door does not slide across. A visitor stands inside the width
// of the doorway and reaches right to tap, so that walking straight on
// afterwards goes through the door. Design values.
// Directions and process context belong to the selected door, not its finish.
const MATERIAL = LINKS.filter((link) => link.type === "material");
function doorNotes(f, d) {
  const into = MATERIAL.find((link) => link.to === f.id),
    out = MATERIAL.find((link) => link.from === f.id);
  return {
    front: into
      ? `In: ${into.label} from ${floorCode(into.from)}`
      : out
        ? `Out: ${out.label} to ${floorCode(out.to)}`
        : "Card reader on the right",
    back: out
      ? `${out.label} goes on to ${floorCode(out.to)}`
      : d.groundOnly
        ? "Exit to the ground and gate"
        : "Landing: stairs and lift",
  };
}
function campusPaving(site, batch) {
  const { bounds, gate, roads } = site,
    midX = (bounds.x0 + bounds.x1) / 2,
    wide = bounds.x1 - bounds.x0,
    southRoad = roads ? roads.eastWest.at(-1) : bounds.z1;
  const ground = (x, z, w, l, col, off = 0) =>
    batch.box(x, -0.11 + off, z, w, 0.18, l, col, "concrete");
  ground(
    midX,
    (bounds.z0 - APRON.north + bounds.z1 + APRON.south) / 2,
    wide + 2 * APRON.side,
    bounds.z1 - bounds.z0 + APRON.north + APRON.south,
    "#819083",
  );
  for (const z of roads?.eastWest ?? []) {
    ground(midX, z, wide + 1, CAMPUS_ROAD.eastWestWidth, "#515c61", 0.02);
    ground(midX, z - 5, wide, 2, "#d4d1ba", 0.035);
    for (let x = bounds.x0 + 3; x < bounds.x1 - 1; x += 8)
      batch.box(x, 0.016, z, 3, 0.016, 0.13, "#e0d8af");
  }
  // The cross roads run from beyond the north fence down to the south road.
  for (const x of roads?.northSouth ?? []) {
    const from = bounds.z0 - CAMPUS_ROAD.northExtension,
      to = southRoad - CAMPUS_ROAD.southInset;
    ground(
      x,
      (from + to) / 2,
      CAMPUS_ROAD.northSouthWidth,
      to - from,
      "#596469",
      0.021,
    );
    for (let z = bounds.z0 + 4; z < southRoad - 3; z += 8)
      batch.box(x, 0.02, z, 0.12, 0.02, 3, "#d0cfb8");
  }
  if (gate) {
    const { apron, lane } = GATEHOUSE;
    ground(gate.x, gate.z, apron.width, apron.length, "#bebfaf", 0.05);
    // Mark the walking lane where the near posts can fall outside a phone's view.
    for (const side of [-1, 1])
      batch.box(
        gate.x + lane.x + side * 0.36,
        0.042,
        gate.z + lane.z - 1.4,
        0.055,
        0.014,
        3.4,
        "#f3ebcb",
        "concrete",
      );
  }
  for (const d of site.buildings) {
    const start = d.groundOnly ? d.shell.hallHalfDepth : 17,
      end = 29;
    ground(d.x, d.z + (start + end) / 2, 44, end - start, "#bdc6ba", 0.035);
    for (let i = 0; i < 8; i++)
      batch.box(d.x - 2.2 + i * 0.63, 0.02, d.z + 28, 0.35, 0.02, 9, "#e9e6cc");
    for (const xx of [-2.62, 2.62])
      batch.box(d.x + xx, 0.021, d.z + 22, 0.12, 0.03, 9, amber);
  }
  return ground;
}

function buildingSkin(batch, division, storeys, detailed) {
  if (division.form?.inherited) juteFacade(batch, division, storeys, detailed);
  else if (division.form)
    processFacade(
      batch,
      division.form,
      storeys,
      detailed,
      entranceTrack(division).inside,
    );
  else facade(batch, division, storeys, detailed);
}

function overviewBuilding(root, batch, d, storeys, cap) {
  if (!storeys) return;
  const height = storeys * H;
  const box = (x, y, z, ...size) => batch.box(d.x + x, y, d.z + z, ...size);
  buildingSkin({ box }, d, storeys, false);
  if (cap && d.form) {
    const roof = new T.Group();
    roof.position.set(d.x, 0, d.z);
    root.add(roof);
    if (d.form.inherited) juteRoof(roof, roof, d, height);
    else processRoof(roof, d.form, height);
  }
  if (!d.form) {
    box(0, height / 2, 0, 44, height, 26, cream, "concrete");
    if (cap) box(0, height - 0.01, 2.8, 45, 0.34, 33.25, "#8c9d9e", "metal");
  }
  for (let level = 0; level < storeys; level++) {
    const y = level * H;
    const track = entranceTrack(d);
    box(0, y + 1.96, track.z, track.width, 3.92, track.depth, "#467673");
    if (!d.groundOnly) {
      box(0, y - 0.18, 16, 44, 0.32, 6, deck);
      box(0, y + 1, 18.6, 44, 0.14, 0.12, iron);
    }
  }
  if (!d.groundOnly)
    box(11, height / 2, 22.93, 3.6, height, 0.18, iron, "metal");
}

export function campusOverview(root, site) {
  const batch = new Batch(root);
  const paving = new Batch(root);
  campusPaving(site, paving);
  paving.flush(false);
  for (const d of site.buildings)
    overviewBuilding(root, batch, d, d.last - d.first + 1, true);
  batch.flush();
}

export function cutawayBase(root, building, level) {
  const batch = new Batch(root);
  overviewBuilding(root, batch, building, level, false);
  batch.flush();
}

export function campusWorld(scene, site, grants, hooks) {
  const { bounds, gate, roads } = site,
    { bridges } = site.walk,
    southRoad = roads ? roads.eastWest.at(-1) : bounds.z1;
  const root = new T.Group();
  scene.add(root);
  const batch = new Batch(root),
    boxes = [],
    doors = new Map(),
    lifts = new Map(),
    targets = [],
    boards = [],
    buildings = [],
    traffic = [];
  // The people's lane at the gate: its reader, where it is, and the gate
  // guard's log of who walked through it, in or out.
  let laneReader = null,
    lane = null,
    laneSide = 0,
    laneLit = 0;
  const gateLog = [];
  let gateBoom,
    gateBarrier,
    gateRaised = false;
  const addbox = (x, y, z, w, h, l) => boxes.push(aabb(x, y, z, w, h, l));
  // Paving receives shadows from the campus. Keep its shallow layers out of the aerial shadow pass.
  const paving = hooks.aerial ? new Batch(root) : batch;
  const ground = campusPaving(site, paving);
  // Planting is authored for one campus; a site without a garden has none yet.
  const gardenVisibility = site.garden
    ? landscape(root, batch, addbox)
    : () => {};
  const outerVisibility = hooks.aerial ? () => {} : perimeter(root, site);
  if (!hooks.aerial) {
    regionalRoadsAround(root, site);
    riverside(root, site);
  }
  // Site perimeter, gate and service poles are inside the manufacturing property.
  for (const z of [bounds.z0, bounds.z1])
    for (let x = bounds.x0; x < bounds.x1; x += 4) {
      if (gate && z === bounds.z1 && Math.abs(x - gate.x) < 8) continue;
      batch.box(x, 1.25, z, 0.11, 2.5, 0.11, iron);
      batch.box(x + 2, 2.1, z, 4, 0.1, 0.09, iron);
      batch.box(x + 2, 0.48, z, 4, 0.08, 0.09, iron);
    }
  for (const x of [bounds.x0, bounds.x1])
    for (let z = bounds.z0; z < bounds.z1; z += 4) {
      batch.box(x, 1.25, z, 0.11, 2.5, 0.11, iron);
      batch.box(x, 1.8, z + 2, 0.1, 0.12, 4, iron);
    }
  if (gate) {
    for (const x of [gate.x - 6, gate.x + 6]) {
      batch.box(x, 2.7, gate.z + 3, 0.38, 5.4, 0.42, iron);
      addbox(x, 2.7, gate.z + 3, 0.38, 5.4, 0.42);
    }
    batch.box(gate.x, 5.18, gate.z + 3, 13, 0.82, 0.55, dark);
    sign(
      root,
      gate.x,
      5.18,
      gate.z + 2.7,
      9,
      0.68,
      label("দক্ষিণ ফটক  /  South gate", site.name + "   •   Bangladesh"),
      { ry: Math.PI },
    );
  }
  if (gate) {
    const G = GATEHOUSE,
      at = (p) => [gate.x + p.x, gate.z + p.z];
    // Reception: a counter under a canopy, where a visitor signs in.
    const [rx, rz] = at(G.reception);
    batch.box(rx, 0.55, rz, 2.2, 1.1, 0.7, deck);
    batch.box(rx, 1.12, rz, 2.3, 0.05, 0.8, dark);
    batch.box(rx - 0.6, 1.17, rz - 0.05, 0.42, 0.04, 0.3, "#f3ebcb"); // visitor register
    addbox(rx, 0.55, rz, 2.2, 1.1, 0.7);
    if (hooks.kit) gateKit(root, targets, gate, hooks);
    for (const dx of [-1.15, 1.15])
      for (const dz of [-1.1, 1.1]) {
        batch.box(rx + dx, 1.35, rz + dz, 0.1, 2.7, 0.1, iron, "metal");
        addbox(rx + dx, 1.35, rz + dz, 0.1, 2.7, 0.1);
      }
    batch.box(rx, 2.74, rz, 2.7, 0.1, 2.6, iron, "metal");
    for (const [sx, sz, ry] of [
      [rx - 1.38, rz, -Math.PI / 2],
      [rx, rz + 1.33, 0],
    ])
      sign(
        root,
        sx,
        2.38,
        sz,
        2.2,
        0.5,
        label("অভ্যর্থনা  /  Reception", "Visitors sign in here"),
        { ry, width: 360 },
      );
    // Security booth, with a window to each lane.
    const [bx, bz] = at(G.booth);
    batch.box(bx, 1.1, bz, 2, 2.2, 2.2, cream);
    batch.box(bx, 2.26, bz, 2.3, 0.12, 2.5, dark);
    batch.box(bx - 1.01, 1.45, bz, 0.03, 0.7, 1.3, "#5f7e84");
    batch.box(bx, 1.45, bz - 1.11, 1.2, 0.7, 0.03, "#5f7e84");
    addbox(bx, 1.1, bz, 2, 2.2, 2.2);
    sign(
      root,
      bx,
      1.98,
      bz - 1.12,
      1.7,
      0.34,
      label("নিরাপত্তা  /  Security", "Show your pass"),
      { ry: Math.PI, width: 300 },
    );
    // The people's lane: two posts and a pass reader.
    const [lx, lz] = at(G.lane);
    for (const side of [-1, 1]) {
      batch.cyl(
        lx + side * G.lane.half,
        0.55,
        lz,
        0.12,
        1.1,
        0.12,
        amber,
        "metal",
      );
      addbox(lx + side * G.lane.half, 0.55, lz, 0.14, 1.1, 0.14);
    }
    batch.box(lx + G.lane.half, 1.2, lz, 0.16, 0.22, 0.08, dark);
    // The lane's reader, on the inner face of the post: it reads the card of
    // a visitor walking through and the gate guard logs them in or out.
    laneReader = cardReader(root, lx + G.lane.half - 0.09, 0, lz, {
      ry: -Math.PI / 2,
    });
    laneReader.userData.show("idle");
    lane = { x: lx, z: lz, inward: Math.sign(G.reception.z - G.lane.z) };
    // The vehicle lane: a boom, lowered, striped.
    const [px, pz] = at(G.boom);
    batch.box(px, 0.6, pz, 0.3, 1.2, 0.3, amber, "metal");
    addbox(px, 0.6, pz, 0.3, 1.2, 0.3);
    gateBoom = new T.Group();
    gateBoom.position.set(px, 1.02, pz);
    root.add(gateBoom);
    const arm = new Batch(gateBoom);
    for (let i = 0; i < 8; i++)
      arm.box(
        -0.3 - ((i + 0.5) * G.boom.reach) / 8,
        0,
        0,
        G.boom.reach / 8,
        0.1,
        0.08,
        i % 2 ? "#f3ebcb" : "#ad312b",
        "metal",
      );
    arm.flush(false);
    gateBarrier = aabb(
      px - 0.3 - G.boom.reach / 2,
      1.02,
      pz,
      G.boom.reach,
      0.1,
      0.08,
    );
  }
  function board(x, z, where, facingNorth = false) {
    for (const side of [-1, 1])
      batch.box(x + side * 1.25, 0.74, z, 0.11, 1.48, 0.12, iron, "metal");
    batch.box(x, 1.62, z, 3.06, 2.02, 0.22, iron, "metal");
    const draw = (p) => directory(site, where, grants, p);
    const s = sign(
      root,
      x,
      1.62,
      z + (facingNorth ? -0.126 : 0.126),
      3,
      1.96,
      draw({ x, z }),
      {
        width: 1024,
        ry: facingNorth ? Math.PI : 0,
      },
    );
    boards.push({ x, z, s, draw, lastX: NaN, lastZ: NaN });
    addbox(x, 1.25, z, 3, 2.6, 0.26);
    targets.push(s);
    s.userData.use = hooks.map;
    s.userData.prompt = "Open the atlas";
  }
  for (const b of site.boards) board(b.x, b.z, b.name, b.facingNorth);
  for (const b of bridges) {
    const dx = b.x1 - b.x0,
      x = (b.x0 + b.x1) / 2;
    batch.box(x, H - 0.13, b.z, dx, 0.26, 3.35, deck);
    for (const side of [-1, 1]) {
      const z = b.z + side * 1.72;
      for (const y of [0.52, 1.12, 3.23])
        batch.box(x, H + y, z, dx, 0.085, 0.095, iron);
      for (let v = b.x0; v < b.x1; v += 3.1) {
        batch.box(v, H + 1.6, z, 0.13, 3.2, 0.13, iron);
        batch.beam([v, H + 0.25, z], [v + 3.05, H + 3.1, z], 0.1, iron);
      }
      addbox(x, H + 0.66, z, dx, 1.32, 0.14);
    }
    batch.box(x, H + 3.38, b.z, dx, 0.18, 3.8, cream);
  }
  for (const d of site.buildings) {
    const group = new T.Group();
    group.position.set(d.x, 0, d.z);
    root.add(group);
    const jute = d.form?.inherited === true,
      shaped = Boolean(d.form);
    const envelope = shaped ? new T.Group() : null;
    if (envelope) {
      envelope.position.copy(group.position);
      root.add(envelope);
    }
    const b = new Batch(group),
      ht = (d.last - d.first + 1) * H;
    const box = (x, y, z, w, h, l, c, s = "enamel") =>
      b.box(x, y, z, w, h, l, c, s);
    const block = (x, y, z, w, h, l) => addbox(d.x + x, y, d.z + z, w, h, l);
    const wall = (x, y, z, w, h, l, c, s) => {
      box(x, y, z, w, h, l, c, s);
      block(x, y, z, w, h, l);
    };
    const outerWall = shaped ? block : wall;
    const storeys = d.last - d.first + 1;
    const track = entranceTrack(d);
    const skin = (batch, detailed) => buildingSkin(batch, d, storeys, detailed);
    if (openJuteRoof(d)) {
      const wallSkin = new T.Group();
      group.add(wallSkin);
      const skinBatch = new Batch(wallSkin);
      skin(skinBatch, true);
      skinBatch.flush();
      wallSkin.traverse((object) => object.layers.enable(1));
    } else skin(b, true);
    // Industrial envelope: there is a real doorway in every storey, not a texture drawn on a sealed wall.
    // A production hall is one open floor: it has no back wall at the
    // standard storey's depth, and no side walls there where it is wider.
    const hall = d.line || d.stackedLine ? new T.Group() : null;
    if (hall) {
      root.add(hall);
      for (let id = d.first; id <= d.last; id++)
        lineHall(hall, d, {
          floor: site.floor(id),
          addbox,
          targets,
          visitorAction: hooks.visitorAction,
          visitorJourney: hooks.visitorJourney,
        });
    }
    const open = hall && lineHallOf(d).half > 22.5;
    if (!hall) outerWall(0, ht / 2, -13, 44, ht, 0.25, cream, "concrete");
    for (const x of open ? [] : [-22, 22]) {
      outerWall(x, ht / 2, 0, 0.25, ht, 26, cream, "concrete");
      for (let z = -12; !shaped && z <= 12; z += 3.5)
        box(
          x + (x > 0 ? 0.16 : -0.16),
          ht / 2,
          z,
          0.13,
          ht,
          0.13,
          "#91a09e",
          "metal",
        );
    }
    for (let l = 0; l < storeys; l++) {
      const y = l * H,
        f = FLOORS[d.first + l - 1];
      for (const xx of [-11.85, 11.85])
        outerWall(xx, y + 2.59, 13, 20.3, 5.18, 0.23, cream, "concrete");
      outerWall(0, y + 4.62, 13, 3.4, 1.22, 0.23, cream);
      box(
        0,
        y + HALL_SLAB.y,
        2.94,
        44,
        HALL_SLAB.thickness,
        32.12,
        deck,
        "concrete",
      );
      if (l > 0) block(0, y - 0.16, 2.94, 44, 0.3, 32.1);
      if (!d.groundOnly)
        for (const x of [-19.3, -4.65])
          box(x, y - 0.115, 21.36, 2.7, 0.23, 4.76, deck, "concrete");
      for (const side of shaped ? [] : [-1, 1]) {
        box(
          side * 11.8,
          y + 3.18,
          13.128,
          19.8,
          1.38,
          0.04,
          "#759398",
          "metal",
        );
        for (let i = 0; i < 10; i++)
          box(
            side * (2.5 + i * 2.03),
            y + 3.18,
            13.17,
            0.085,
            1.44,
            0.09,
            iron,
          );
        box(side * 22.15, y + 3.2, 0, 0.045, 1.4, 24, "#77949b", "metal");
        for (let z = -12; z <= 12; z += 2)
          box(side * 22.18, y + 3.2, z, 0.07, 1.46, 0.1, iron);
        box(side * 11.7, y + 0.37, 13.16, 19.8, 0.32, 0.1, d.color);
      }
      if (!d.groundOnly) {
        for (const xx of [-21.5, -14, 3.2, 18.5, 21.5]) {
          box(xx, y + 2.55, 18.65, 0.23, 5.1, 0.23, iron, "metal");
          block(xx, y + 2.55, 18.65, 0.23, 5.1, 0.23);
        }
        box(0, y + 4.95, 18.65, 44, 0.35, 0.28, dark, "metal");
      }
      const rail = (lo, hi, z) => {
        if (hi <= lo) return;
        const mid = (lo + hi) / 2,
          w = hi - lo;
        box(mid, y + 1.13, z, w, 0.09, 0.11, iron, "metal");
        box(mid, y + 0.48, z, w, 0.07, 0.08, iron);
        for (let xx = lo; xx < hi; xx += 2.25)
          box(xx, y + 0.53, z, 0.07, 1.08, 0.08, iron);
        block(mid, y + 0.54, z, w, 1.1, 0.08);
      };
      if (l) {
        for (const [a, c] of [
          [-22, -20.65],
          [-18, -6],
          [-3.3, 9.38],
          [12.62, 14.69],
          [17.81, 22],
        ])
          rail(a, c, 19);
        for (const xx of [-22, 22])
          if (
            l !== 1 ||
            !bridges.some(
              (br) => br.z === d.z + 16 && (xx === 22 ? br.a : br.b) === d.id,
            )
          ) {
            box(xx, y + 1.05, 16, 0.1, 0.12, 6, iron);
            block(xx, y + 0.55, 16, 0.1, 1.1, 6);
          }
      }
      if (l < storeys - 1) {
        for (let i = 0; i < 32; i++) {
          const t = (i + 0.5) / 32;
          box(
            -18 + t * 12,
            y + H * t - 0.085,
            21.4,
            12 / 32 + 0.02,
            0.17,
            4.65,
            deck,
            "concrete",
          );
        }
        for (const zz of [19.18, 23.65]) {
          b.beam([-18, y + 1.04, zz], [-6, y + H + 1.04, zz], 0.1, iron);
          for (let i = 0; i <= 6; i++)
            box(
              -18 + 2 * i,
              y + (H * i) / 6 + 0.52,
              zz,
              0.07,
              1.05,
              0.07,
              iron,
            );
        }
      }
      if (!d.groundOnly)
        for (const xx of [-19.3, -4.65]) rail(xx - 1.35, xx + 1.35, 23.72);
      // Separation between stair crossovers and the gallery prevents stepping out at half height.
      if (l < storeys - 1) {
        block(-12, y + H / 2, 19.14, 11.95, H, 0.12);
        block(-12, y + H / 2, 23.78, 12, H, 0.12);
      }
      const pocket = trackClearance(d, y);
      if (pocket) boxes.push(pocket);
      const door = solid(
        group,
        "box",
        0,
        y + 1.96,
        track.z,
        track.width,
        3.92,
        track.depth,
        "#467673",
      );
      const handle = solid(
        group,
        "box",
        0.95,
        y + 1.05,
        track.z + 0.13,
        0.15,
        0.48,
        0.1,
        amber,
      );
      const notes = doorNotes(f, d);
      const training = hooks.floorRegister?.has(f.id);
      const entryHint = training
        ? FLOOR_VISIT_PURPOSE + " · " + notes.front
        : notes.front;
      const back = sign(
        group,
        0,
        y + 1.82,
        track.z - 0.12,
        2.65,
        0.62,
        label("বাহির  /  Exit"),
        { ry: Math.PI },
      );
      const rec = {
        f,
        d,
        y,
        group,
        door,
        handle,
        track,
        back,
        open: 0,
        want: false,
        pending: false,
        hold: 0,
        block: aabb(d.x, y + 2, d.z + 13, 3.45, 4, 0.24),
      };
      rec.closed = closedEntrance(d, rec.block);
      doors.set(f.id, rec);
      if (track.inside) {
        // Keep the reader at its existing reach after removing the glazing.
        const wall = d.form.hall.z1 + FACADE_WALL_DEPTH / 2;
        const back = DOOR_READER.z - READER.depth / 2;
        box(
          DOOR_READER.x,
          y + READER.mount,
          (wall + back) / 2,
          READER.width + 0.02,
          READER.height + 0.02,
          back - wall,
          iron,
          "metal",
        );
      }
      if (jute)
        box(
          DOOR_READER.x,
          y + 1.2,
          DOOR_READER.juteZ - 0.028,
          0.145,
          0.21,
          0.04,
          dark,
          "metal",
        );
      rec.reader = cardReader(
        group,
        DOOR_READER.x,
        y,
        jute ? DOOR_READER.juteZ : DOOR_READER.z,
        {
          stand: {
            x: d.x + DOOR_READER.standX,
            y,
            z: d.z + DOOR_READER.standZ,
          },
        },
      );
      // After the tap the visitor looks on through the doorway.
      rec.reader.userData.ahead = {
        x: d.x + DOOR_READER.standX,
        z: d.z + DOOR_READER.standZ - 4,
      };
      for (const o of [door, handle, back, rec.reader.userData.body]) {
        // An inside click may hit the bare leaf above or below the exit sign.
        const leaving = (hit) =>
          o === back || (o === door && hit?.face?.normal.z < 0);
        if (o !== rec.reader.userData.body)
          o.userData.hint = (hit) => (leaving(hit) ? notes.back : entryHint);
        o.userData.use = () => hooks.door(rec);
        o.userData.title =
          o === rec.reader.userData.body
            ? "Card reader · " + rec.f.code
            : o === handle
              ? "Door handle · " + rec.f.code
              : rec.f.code + " · " + rec.f.name;
        o.userData.prompt = (hit) =>
          leaving(hit)
            ? "Leave " + rec.f.code
            : grants.includes(rec.f.id)
              ? "Scan card · Enter " + rec.f.code
              : "Scan card · " + rec.f.code + " is not on your pass";
        targets.push(o);
      }
      sign(
        group,
        0,
        y + 4.3,
        13.18,
        8,
        0.83,
        label(
          `${d.code}   ${d.short}`,
          `${f.code}    ${f.name}`,
          dark,
          d.color,
        ),
      );
      if (!d.groundOnly) {
        box(13.03, y + 1.56, 19.058, 1.08, 0.94, 0.1, dark, "metal");
        box(13.03, y + 0.54, 19.058, 0.12, 1.08, 0.12, iron, "metal");
        block(13.03, y + 0.49, 19.058, 0.15, 0.98, 0.15);
        const cs = sign(
          group,
          13.03,
          y + 1.56,
          18.98,
          1.0,
          0.86,
          label("Call lift", f.code, dark, amber),
          { ry: Math.PI, width: 200 },
        );
        targets.push(cs);
        cs.userData.use = () => hooks.call(d, l);
        cs.userData.prompt = "Call the lift";
      }
    }
    if (jute) {
      const roofDetail = new T.Group();
      group.add(roofDetail);
      juteRoof(envelope, roofDetail, d, ht);
    } else if (shaped) processRoof(envelope, d.form, ht);
    else box(0, ht - 0.01, 2.8, 45, 0.34, 33.25, "#8c9d9e", "metal");
    for (let x = -19; !shaped && x < 20; x += 8) {
      box(x, ht + 0.7, -4, 5.8, 1.35, 7, "#879da1", "metal");
      for (let z = -6.9; z < 0; z += 0.6)
        box(x, ht + 1.39, z, 5.4, 0.075, 0.18, "#627c83", "metal");
    }
    if ([3, 5, 8, 12].includes(d.id))
      for (let i = 0; i < 3; i++) {
        b.cyl(
          10 + i * 3.2,
          ht + 2.4,
          -9,
          1.25,
          4.8 + i * 0.65,
          1.25,
          "#a9b7b5",
          "metal",
        );
        b.cyl(
          10 + i * 3.2,
          ht + 4.8 + i * 0.33,
          -9,
          1.4,
          0.2,
          1.4,
          iron,
          "metal",
        );
      }
    if (!d.groundOnly) {
      // Shaft open to the gallery at each landing. Its sides/back are solid, including at grade.
      wall(9.25, ht / 2, 20.94, 0.18, ht, 4.1, dark, "metal");
      wall(12.75, ht / 2, 20.94, 0.18, ht, 4.1, dark, "metal");
      wall(11, ht / 2, 22.93, 3.6, ht, 0.18, iron, "metal");
      for (let level = 0; level < storeys; level++) {
        const y = level * H;
        for (let i = 0; i < 8; i++)
          box(
            9.48 + i * 0.445,
            y + 2.6,
            23.045,
            0.045,
            5.19,
            0.06,
            "#6e878b",
            "metal",
          );
        box(11, y + 3.82, 23.105, 3.65, 0.22, 0.15, d.color, "metal");
      }
      sign(
        group,
        11,
        2.32,
        23.16,
        3.25,
        1.56,
        label(
          `${d.code}  /  Lift`,
          `${buildingFloorCodes(d)}   •   Board at landing`,
          dark,
          amber,
        ),
        { width: 440 },
      );
      sign(
        group,
        -4.57,
        1.24,
        23.795,
        2.62,
        0.72,
        label("Stairs", "Enter at west end  ←", dark, amber),
        { width: 340 },
      );
      const car = new T.Group();
      group.add(car);
      const cb = new Batch(car);
      cb.box(11, -0.08, 20.88, 3.42, 0.16, 3.92, iron, "metal");
      cb.box(11, 1.7, 22.72, 3.39, 3.4, 0.13, "#819997", "metal");
      for (const xx of [9.38, 12.62])
        cb.box(xx, 1.7, 20.85, 0.08, 3.4, 3.74, "#a5b6ae", "metal");
      cb.box(11, 3.45, 20.85, 3.3, 0.12, 3.92, cream);
      const carLeft = solid(
          car,
          "box",
          10.61,
          1.12,
          liftDoor.cabZ,
          0.78,
          2.22,
          0.12,
          "#6f8587",
        ),
        carRight = solid(
          car,
          "box",
          11.39,
          1.12,
          liftDoor.cabZ,
          0.78,
          2.22,
          0.12,
          "#6f8587",
        );
      cb.flush();
      const lift = {
        d,
        y: 0,
        dest: 0,
        moving: false,
        // Passenger controller settings are in metres and seconds.  The
        // 1.4 m centre-opening reference matches the KONE TranSys DX planning
        // guide's 1,400 mm passenger door option.
        aperture: 0,
        hold: 0,
        opening: false,
        queue: new Set(),
        dwell: 3.5,
        speed: 0,
        car,
        stops: [],
        panel: null,
        carLeft,
        carRight,
      };
      // The reader in the car, beside the floor panel: a floor needs a card.
      lift.reader = cardReader(car, 12.42, 0, 22.645, { ry: Math.PI });
      lifts.set(d.id, lift);
      const panelDraw = (c, w, h) => {
        c.fillStyle = dark;
        c.fillRect(0, 0, w, h);
        text(c, "Passenger / goods lift", w * 0.06, h * 0.11, w * 0.052);
        const current = Math.round(lift.y / H),
          level = clamp(current, 0, storeys - 1),
          state = lift.moving
            ? `Moving to ${floorCode(d.first + lift.dest)}`
            : lift.stops[level]?.open > 0.94
              ? "Doors open"
              : "Doors closed";
        text(
          c,
          `${floorCode(d.first + level)}  ·  ${state}`,
          w * 0.06,
          h * 0.2,
          w * 0.035,
          "#d8e7de",
        );
        text(
          c,
          "Select an assigned floor  ·  Ground is exit",
          w * 0.06,
          h * 0.25,
          w * 0.027,
          "#b8ceca",
        );
        for (let l = 0; l < storeys; l++) {
          const xx = 0.05 + (l % 3) * 0.3,
            yy = 0.27 + Math.floor(l / 3) * 0.227,
            enabled = grants.includes(d.first + l) || !l,
            selected = l === lift.dest;
          c.fillStyle = selected ? "#7f9f66" : enabled ? "#406e65" : "#4d5251";
          c.fillRect(w * xx, h * yy, w * 0.27, h * 0.17);
          text(
            c,
            floorCode(d.first + l),
            w * (xx + 0.023),
            h * (yy + 0.075),
            w * 0.048,
          );
          text(
            c,
            !l ? "Ground / exit" : enabled ? "Assigned" : "Locked",
            w * (xx + 0.023),
            h * (yy + 0.14),
            w * 0.026,
            enabled ? "#d6efda" : "#ffd491",
          );
        }
      };
      const signs = sign(car, 11, 1.62, 22.63, 2.48, 1.95, panelDraw, {
        ry: Math.PI,
        width: 600,
      });
      signs.userData.prompt = "Choose a floor";
      signs.userData.keyAt = (hit) => {
        if (!hit?.uv) return;
        const u = hit.uv.x,
          v = 1 - hit.uv.y,
          col = Math.floor((u - 0.05) / 0.3),
          row = Math.floor((v - 0.27) / 0.227);
        if (
          col < 0 ||
          col > 2 ||
          row < 0 ||
          u - 0.05 - col * 0.3 > 0.27 ||
          v - 0.27 - row * 0.227 > 0.18
        )
          return;
        const l = row * 3 + col;
        if (l < storeys) return l;
      };
      signs.userData.use = (hit) => {
        const floor = signs.userData.keyAt(hit);
        if (floor !== undefined) hooks.ride(d, floor);
      };
      targets.push(signs);
      lift.panel = signs;
      for (let l = 0; l < storeys; l++) {
        // Centre-opening landing leaves match the two car leaves. The travel and
        // dwell values are commissioning settings, based on controller dwell
        // timers and the 1.4 m centre-opening reference in KONE TranSys DX.
        for (const side of [-1, 1])
          wall(
            11 + side * 1.285,
            l * H + 1.15,
            18.865,
            1.01,
            2.3,
            0.1,
            "#aebcb4",
            "metal",
          );
        box(11, l * H + 2.41, 18.865, 3.6, 0.27, 0.1, "#889b96", "metal");
        const left = solid(
            group,
            "box",
            10.61,
            l * H + 1.12,
            liftDoor.landingZ,
            0.78,
            2.22,
            0.12,
            "#6f8587",
          ),
          right = solid(
            group,
            "box",
            11.39,
            l * H + 1.12,
            liftDoor.landingZ,
            0.78,
            2.22,
            0.12,
            "#6f8587",
          ),
          indicator = solid(
            group,
            "box",
            13.03,
            l * H + 1.56,
            19.058,
            0.1,
            0.18,
            0.06,
            "#4d6b61",
          );
        const stripe = sign(
          group,
          11,
          l * H + 1.42,
          18.885,
          0.65,
          0.5,
          label("Lift", "Call at right"),
          { ry: Math.PI, width: 280 },
        );
        lift.stops.push({
          left,
          right,
          indicator,
          open: 0,
          wantOpen: false,
          hold: 0,
          blocked: 0,
          stripe,
          block: aabb(d.x + 11, l * H + 1.2, d.z + 19, 3.5, 2.4, 0.15),
          display: "closed",
        });
      }
      sign(
        group,
        -9,
        4.38,
        19,
        15.8,
        1,
        label(
          `${d.code}    ${d.short}`,
          `${buildingFloorCodes(d)}     •     Stairs west / lift east`,
          dark,
          amber,
        ),
      );
    }
    board(d.x + 6, d.z + 13.65, `${d.code} lobby`);
    b.flush();
    // Behind a closed floor door only the interior layer is drawn; a
    // production hall and the walls and roof round it are all one floor, so
    // they belong to it too.
    if (hall)
      for (const part of [group, envelope])
        part?.traverse((o) => o.layers.enable(1));
    // Keep the arrival entrance, its door signs and glazing together across
    // the hall's 45 m transition. Only the room contents need to unload.
    if (hooks.aerial || track.inside) {
      buildings.push({ d, group, envelope, hall });
      continue;
    }
    const shell = new T.Group();
    shell.position.copy(group.position);
    root.add(shell);
    const lb = new Batch(shell);
    if (!shaped) {
      lb.box(0, ht / 2, 0, 44, ht, 26, cream, "concrete");
      lb.box(0, ht, 2.8, 45, 0.36, 33.2, "#83989b", "metal");
    }
    skin(lb, false);
    for (let l = 0; l < storeys; l++) {
      if (!shaped)
        lb.box(0, l * H + 3.24, 13.1, 42, 1.45, 0.14, "#67858c", "metal");
      else
        lb.box(
          0,
          l * H + 1.96,
          track.z,
          track.width,
          3.92,
          track.depth,
          "#467673",
        );
      if (!d.groundOnly) {
        lb.box(0, l * H + 1, 18.6, 44, 0.24, 0.15, iron);
        lb.box(0, l * H - 0.18, 16, 44, 0.32, 6, deck);
      }
      for (const side of shaped ? [] : [-1, 1])
        lb.box(
          side * 22.08,
          l * H + 3.2,
          0,
          0.14,
          1.45,
          23.8,
          "#698990",
          "metal",
        );
    }
    if (!d.groundOnly)
      for (let x = -21; x < 22; x += 7)
        lb.box(x, ht / 2, 18.65, 0.24, ht, 0.24, iron, "metal");
    for (let x = -18; !shaped && x < 21; x += 10)
      lb.box(x, ht + 0.65, -4, 5, 1.3, 8, "#7e9599", "metal");
    lb.flush();
    buildings.push({ d, group, shell, envelope, hall });
  }
  const service = site.service;
  // The compact park's service building is the measured F64 logistics bay.
  // Register-derived campuses describe their service yards in data and use
  // the service-yard builders instead of inheriting F64-only labels.
  if (service && site.slug === "park") {
    // F64 is the logistics department address. Heavy vehicles load at grade, not at its fourth-storey gallery.
    ground(service.x + 24.2, service.z - 1, 6.6, 22.1, "#989992", 0.044);
    batch.box(
      service.x + 23.8,
      4.7,
      service.z - 1,
      3.65,
      0.2,
      18.8,
      iron,
      "metal",
    );
    for (const z of [service.z - 10, service.z + 8]) {
      batch.box(service.x + 25.55, 2.32, z, 0.15, 4.64, 0.16, iron, "metal");
      addbox(service.x + 25.55, 2.32, z, 0.15, 4.64, 0.16);
      batch.beam(
        [service.x + 22.24, 3.73, z],
        [service.x + 24.1, 4.6, z],
        0.13,
        iron,
      );
    }
    for (const dz of [-6, 4]) {
      const x = service.x + 22.2,
        z = service.z + dz;
      batch.box(x, 2.18, z, 0.12, 4.18, 4.5, "#7a8c90", "metal");
      for (let y = 0.4; y < 4.2; y += 0.32)
        batch.box(x + 0.085, y, z, 0.07, 0.045, 4.46, "#526b72", "metal");
      batch.box(x + 0.63, 0.56, z, 1.22, 1.12, 4.86, deck, "concrete");
      addbox(x + 0.63, 0.56, z, 1.22, 1.12, 4.86);
      sign(
        root,
        x + 0.14,
        4.11,
        z,
        5.1,
        0.81,
        label(
          `F64 / Dock ${dz < 0 ? "01" : "02"}`,
          dz < 0 ? "Outbound cartons at grade" : "Recovered fiber at grade",
        ),
        { ry: Math.PI / 2, width: 380 },
      );
      for (const i of [-1, 1]) {
        batch.cyl(x + 1.38, 0.55, z + i * 2.65, 0.17, 1.1, 0.17, amber);
        addbox(x + 1.38, 0.55, z + i * 2.65, 0.21, 1.1, 0.21);
        batch.box(
          x + 1.26,
          0.91,
          z + i * 1.84,
          0.09,
          0.49,
          0.18,
          "#384247",
          "enamel",
        );
        batch.box(x + 3.4, 0.061, z + i * 2.68, 3.26, 0.022, 0.09, amber);
      }
      for (let i = 0; i < 9; i++)
        batch.box(
          x + 1.255,
          0.51,
          z - 2.04 + i * 0.51,
          0.088,
          0.28,
          0.24,
          i % 2 ? iron : amber,
        );
    }
    ground(service.x - 25.9, service.z, 3.4, 13.8, "#65777a", 0.065);
    for (const side of [-1, 1])
      batch.box(
        service.x - 25.9 + side * 1.67,
        0.09,
        service.z,
        0.1,
        0.065,
        13.8,
        amber,
      );
    sign(
      root,
      service.x - 25.9,
      1.15,
      service.z - 7.04,
      2.8,
      0.8,
      label("F64 / Weighbridge", "Logistics yard   •   at grade"),
      { width: 360 },
    );
  }
  // Utility header follows the boundary, not the public footway.
  const header = bounds.z0 + 3;
  for (let x = bounds.x0 + 7; x <= bounds.x1 - 7; x += 12) {
    const pole = [x, 2.45, header, 0.24, 4.9, 0.34];
    batch.box(...pole, iron);
    addbox(...pole);
    batch.box(x, 4.93, header, 0.35, 0.2, 2.5, iron);
  }
  for (let i = 0; i < 3; i++)
    batch.beam(
      [bounds.x0 + 5, 5.16, header - 0.8 + i * 0.7],
      [bounds.x1 - 4, 5.16, header - 0.8 + i * 0.7],
      0.45,
      i === 2 ? "#427981" : "#bac3ba",
    );
  // Street lamps stand at the junctions of every second cross road.
  for (const x of (roads?.northSouth ?? []).filter((_, i) => i % 2))
    for (const z of roads.eastWest) {
      // Keep the post outside both road envelopes. The former one-metre
      // offset put its collision box in the turning lane at each junction.
      const offset = z === southRoad ? 5 : 5.5,
        lampX = x - 5.5,
        at = z - offset,
        pole = [lampX, 3.25, at, 0.18, 6.5, 0.18];
      batch.cyl(...pole, iron);
      addbox(...pole);
      batch.box(lampX + 0.63, 6.52, at, 1.45, 0.13, 0.37, iron);
      batch.box(lampX + 1.1, 6.43, at, 0.48, 0.08, 0.37, "#f3ebcb");
    }
  const campusFacilities = facilities(root, batch, addbox, targets, site);
  if (hooks.aerial) paving.flush(false);
  batch.flush();
  // No delivery traffic for a visitor without it: the roads are simply quiet.
  for (const [i, drive] of (site.loop && hooks.trucks !== false
    ? truckFleet(site.loop, TRUCK.cruise * (hooks.aerialTime ?? 0))
    : []
  ).entries()) {
    const truck = deliveryTruck(root, i);
    truck.drive = drive;
    truck.place(drive.pose, drive.travelled);
    traffic.push(truck);
  }
  // Each floor's security guard keeps its door, outside, on the gallery.
  const radios = new Map();
  const stopDoorPosts = [...doors.values()]
    .map((door) =>
      doorPostFixtures(root, door, boxes, targets, hooks.floorRegister, radios),
    )
    .filter(Boolean);
  const doorGuard = floorDoorGuard(root, doors, {
    cards: hooks.cards,
    boxes,
    radios,
    floorRegister: hooks.floorRegister,
  });
  const freight = cartLifts(root, boxes, site);
  const supportLifts = new Map(lifts);
  for (const [id, l] of freight.lifts) supportLifts.set("cart/" + id, l);
  // Yard crew, in the order of yardRoles. The liaison, the receptionist and
  // the gate guard keep their posts by the gate; the other two walk a beat.
  const posts = [
    { site: "South gate", at: gate ? [gate.x - 2.4, gate.z + 0.6] : [0, 0] },
    ...yardPatrols(site, boxes).map((walk) => ({ site: walk.site, walk })),
    ...(gate
      ? [
          {
            site: "Gate reception",
            // Office dress, no hard hat.
            body: { variant: 2, helmet: false, uniform: 3 },
            at: [
              gate.x + GATEHOUSE.reception.x,
              gate.z + GATEHOUSE.reception.z + 0.75,
            ],
          },
          {
            site: "Security gate",
            // Shirt and trousers in the guards' colour, no hard hat.
            body: { variant: 0, helmet: false, uniform: 1 },
            at: [gate.x + GATEHOUSE.guard.x, gate.z + GATEHOUSE.guard.z],
          },
        ]
      : []),
  ];
  const crew = posts.map((post, i) =>
    makeBody(root, {
      ...(post.body ?? { variant: i % 3 }),
      card: cardFor({ job: "yard", index: i }, hooks.cards).colour,
    }),
  );
  crew.forEach((v, i) => {
    v.group.userData.contact = {
      floor: 0,
      job: "yard",
      index: i,
      name: i === 0 ? `Campus liaison officer Â· ${site.name}` : yardRoles[i],
      site: i === 0 ? "Liaison office" : posts[i].site,
      campus: site.slug,
      guide: i === 0,
    };
    v.clock = 0;
  });
  function dynamicBoxes(p) {
    const local = boxes.filter(
      (b) =>
        p.x > b.x0 - 7 &&
        p.x < b.x1 + 7 &&
        p.z > b.z0 - 7 &&
        p.z < b.z1 + 7 &&
        p.y > b.y0 - 8 &&
        p.y < b.y1 + 5,
    );
    if (gateBarrier && gateBoom.rotation.z > -1.28) local.push(gateBarrier);
    for (const r of doors.values())
      if (
        r.open < DOOR_WALK_OPEN &&
        Math.abs(p.x - r.d.x) < 8 &&
        Math.abs(p.z - r.d.z - 13) < 8 &&
        Math.abs(p.y - r.y) < 6
      )
        local.push(r.closed);
    for (const lift of lifts.values())
      if (
        Math.abs(p.x - lift.d.x - 11) < 5 &&
        Math.abs(p.z - lift.d.z - 19) < 5
      )
        local.push(...passengerBarriers(lift, p));
    local.push(...freight.near(p), ...trafficBoxes(p.x, p.z));
    return local;
  }
  function trafficBoxes(x, z) {
    const local = [];
    for (const t of traffic) {
      const { position } = t.group;
      if (Math.abs(position.x - x) < 15 && Math.abs(position.z - z) < 15)
        local.push(truckObstacle(t.drive));
    }
    const guard = doorGuard?.box({ x, z });
    if (guard) local.push(guard);
    for (const { group } of crew)
      if (Math.hypot(x - group.position.x, z - group.position.z) < 11)
        local.push(
          aabb(group.position.x, 0.9, group.position.z, 0.52, 1.8, 0.4),
        );
    return local;
  }
  function update(dt, time, p, shuttleBox) {
    if (gateBoom)
      gateBoom.rotation.z += clamp(
        (gateRaised ? -Math.PI / 2 : 0) - gateBoom.rotation.z,
        -dt * 1.7,
        dt * 1.7,
      );
    freight.step(dt, p);
    doorGuard?.step(dt, p, hooks.aerial, hooks.paused?.());
    if (lane) {
      const inLane =
          Math.abs(p.x - lane.x) < GATEHOUSE.lane.half && Math.abs(p.y) < 1,
        side = Math.sign(p.z - lane.z) || laneSide;
      if (inLane && laneSide && side !== laneSide) {
        const direction = side === lane.inward ? "in" : "out";
        laneReader.userData.show("granted");
        laneLit = time + READER.answer;
        gateLog.push({ direction, at: +time.toFixed(2) });
        hooks.lane?.(direction);
      }
      if (inLane || Math.abs(p.z - lane.z) > 1.5) laneSide = side;
      if (laneLit && time > laneLit) {
        laneLit = 0;
        laneReader.userData.show("idle");
      }
    }
    campusFacilities.update(time, p);
    for (const r of doors.values()) {
      if (!r.want && !r.open) continue;
      if (
        r.open > 0.91 &&
        Math.abs(p.x - r.d.x) < 1.98 &&
        p.z > r.closed.z0 - 0.52 &&
        p.z < r.closed.z1 + 0.52 &&
        Math.abs(p.y - r.y) < 0.5
      ) {
        r.want = true;
        r.hold = time + 0.7;
      }
      r.open = clamp(r.open + (r.want ? 1 : -1) * dt * 3, 0, 1);
      const off = -r.track.travel * r.open;
      r.door.position.x = r.back.position.x = off;
      r.handle.position.x = 0.95 + off;
      if (
        r.want &&
        (Math.hypot(p.x - r.d.x, p.z - r.d.z - 13) > DOOR_HOLD_REACH ||
          Math.abs(p.y - r.y) > 2) &&
        time > r.hold
      )
        r.want = false;
    }
    for (const lift of lifts.values()) passengerStep(lift, dt, p);
    crew.forEach((person, i) => {
      const attend =
        person.group.userData.talking ||
        person.group.userData.waitUntil > performance.now();
      if (!attend) person.clock += dt;
      const post = posts[i],
        still = !!post.at,
        // Keep the vehicle lane clear when the gate is opened for a shuttle.
        { x, z, vx, vz } = still
          ? {
              x: post.at[0] - (i === 0 && gateRaised ? 2.4 : 0),
              z: post.at[1],
              vx: 0,
              vz: 0,
            }
          : yardPatrolPose(post.walk, person.clock, i * 2.1, !attend),
        speed = Math.hypot(vx, vz);
      person.group.position.set(x, 0, z);
      person.group.visible =
        hooks.aerial ||
        (Math.hypot(p.x - x, p.z - z) < 42 && Math.abs(p.y) < 7);
      person.setDetail(hooks.aerial ? 0 : Math.hypot(p.x - x, p.z - z));
      const yaw =
          attend || still ? Math.atan2(x - p.x, z - p.z) : Math.atan2(-vx, -vz),
        diff = yaw - person.group.rotation.y;
      person.group.rotation.y += angleDelta(0, diff) * Math.min(1, dt * 7);
      person.distance = (person.distance || 0) + speed * dt;
      person.setMotion(person.distance * 4.7, speed, false, dt);
    });
    // Trucks brake for a person or a cart in their path and hold a gap behind it.
    trafficStep(
      traffic.map((t) => t.drive),
      dt,
      p.seated ? null : aabb(p.x, p.y + 0.9, p.z, 0.8, 1.8, 0.8),
      shuttleBox ? { ...shuttleBox.footprint, y: shuttleBox.y0 } : null,
    );
    for (const t of traffic) t.place(t.drive.pose, t.drive.travelled);
  }
  // How far a visitor is from a building: from its centre, or for a
  // production hall, from the nearest point along its length, so the whole
  // hall is near while the visitor walks it.
  function reach(d, p) {
    const line = lineHallOf(d);
    if (!line) return Math.hypot(d.x - p.x, d.z - p.z);
    const spread = line.half - line.bayHalf,
      x = clamp(p.x, d.x - spread, d.x + spread),
      z = clamp(p.z, d.z + Math.min(0, line.north + line.bayHalf), d.z);
    return Math.hypot(x - p.x, z - p.z);
  }
  function locality(p) {
    outerVisibility(p);
    freight.locality(p);
    gardenVisibility(p);
    for (const { group, shell, envelope, hall, d } of buildings) {
      const dist = reach(d, p);
      group.visible = dist < (shell ? 45 : 211);
      if (shell) shell.visible = !group.visible && dist < 211;
      if (envelope) envelope.visible = dist < 211;
      // The line hall stays drawn while its own floor is cut away round the
      // visitor, so it follows distance alone.
      if (hall) hall.visible = dist < 45;
    }
    for (const b of boards) {
      if (Math.hypot(p.x - b.x, p.z - b.z) >= 17) continue;
      if (Math.hypot(p.x - b.lastX, p.z - b.lastZ) < 0.45) continue;
      b.s.userData.redraw(b.draw(p));
      b.lastX = p.x;
      b.lastZ = p.z;
    }
  }
  return {
    site,
    root,
    doors,
    lifts,
    people: [
      ...crew.map((person) => person.group),
      ...(doorGuard ? [doorGuard.group] : []),
    ],
    floorGuard: doorGuard,
    get guardRadio() {
      return radios.get(doorGuard?.group.userData.contact?.floor);
    },
    gateLog: () => gateLog.slice(-20),
    boxes,
    dynamicBoxes,
    regionalGate(open) {
      gateRaised = open;
    },
    // The boom's footprint while it still bars the vehicle lane.
    gateBarrier: () =>
      gateBarrier && gateBoom.rotation.z > -1.28 ? gateBarrier : null,
    supportLifts,
    freight,
    trafficBoxes,
    // Metres from a point to the nearest delivery truck.
    nearestTruck: (at) =>
      Math.min(
        Infinity,
        ...traffic.map((t) =>
          Math.hypot(t.group.position.x - at.x, t.group.position.z - at.z),
        ),
      ),
    targets,
    update,
    locality,
    cutaway(division, level = Infinity) {
      for (const { d, group, envelope, hall } of buildings) {
        group.visible = d.id !== division;
        if (envelope) envelope.visible = group.visible;
        if (hall)
          for (const [storey, room] of hall.children.entries())
            room.visible = group.visible || storey <= level;
      }
    },
    dispose() {
      for (const stop of stopDoorPosts) stop();
      for (const person of crew) person.dispose();
      doorGuard?.dispose();
      laneReader?.userData.dispose();
      disposeGroup(root);
    },
  };
}
