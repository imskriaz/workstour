import * as T from "three";
import { Batch, sign, label } from "./render-kit.js";
import { STOREY_HEIGHT as H } from "../core/world.js";
import { HALL_SLAB, lineHallOf } from "../core/line-layout.js";
import { machine, PALETTE } from "./line-machines.js";
import { equipmentPiece } from "./line-equipment.js";
import { officeFurnishings } from "./office-furnishings.js";
import { drawHallRooms } from "./office-rooms.js";
import { floorObjectsOf, surfaceTop } from "../core/floor-objects.js";
import { drawWorkObjects } from "./floor-objects-scene.js";
import { objectCode } from "../core/codes.js";
import { FLOORS } from "../shared/campus.js";

// A production hall: one open floor from the floor door back to the far
// wall, with every machine of the register's working quantity at its
// footprint (core/line-layout.js). There is no separate teaching room: the
// machines a visitor meets are the line's own. Selecting one opens the information panel on it.

// One invisible box per machine is what a visitor selects: the outline then
// rings that machine alone, and the yarn packages drawn on it stay out of
// the way of selection.
// Light fittings across the hall, in metres: a design value.
const LIGHT_PITCH = 6;
const PICK = new T.MeshBasicMaterial({ visible: false });
const UNIT = new T.BoxGeometry(1, 1, 1);

export function lineHall(
  root,
  d,
  {
    addbox,
    targets,
    visitorAction,
    visitorJourney,
    floor = FLOORS[d.first - 1],
  } = {},
) {
  const hall = lineHallOf(d, floor);
  if (!hall) return null;
  const { back, north, half, front } = hall;
  const group = new T.Group();
  group.name = `${floor.code} line hall`;
  const base = floor.level * H;
  group.position.set(d.x, base, d.z);
  root.add(group);
  const batch = new Batch(group),
    collide = (x, y, z, w, h, l) => addbox(d.x + x, base + y, d.z + z, w, h, l),
    solid = (x, y, z, w, h, l, color, surface) => {
      batch.box(x, y, z, w, h, l, color, surface);
      collide(x, y, z, w, h, l);
    };
  // The hall's floor beyond the standard storey's slab, which the storey
  // draws itself and which ends just past its back line: behind it, and
  // beside it where the hall is wider. The finish over all of it comes with
  // the floor (src/line-floor.js).
  const seam = back - 0.12;
  const slab = (x, z, w, l) =>
    w > 0 &&
    l > 0 &&
    batch.box(
      x,
      HALL_SLAB.y,
      z,
      w,
      HALL_SLAB.thickness,
      l,
      PALETTE.floor,
      "concrete",
    );
  slab(0, (seam + north) / 2, 2 * half, seam - north);
  for (const side of [-1, 1])
    slab(
      (side * (half + hall.bayHalf)) / 2,
      (front + seam) / 2,
      half - hall.bayHalf,
      front - seam,
    );
  // Rows of light fittings under the roof, over the whole hall.
  for (let z = front - LIGHT_PITCH / 2; z > north + 1; z -= LIGHT_PITCH)
    for (let x = -half + 3; x < half - 2; x += 4)
      batch.box(x, H - 0.55, z, 1.25, 0.07, 0.22, "#fbf6e4", "enamel");
  // The outer walls: the facade draws their outside. The front wall's
  // middle, with the floor door, belongs to the standard storey.
  for (const x of [-half, half])
    collide(x, H / 2, (front + north) / 2, 0.3, H, front - north);
  collide(0, H / 2, north, 2 * half, H, 0.3);
  // Beside the storey, the front wall's inner face is the hall's own.
  for (const side of [-1, 1])
    if (half > hall.bayHalf)
      solid(
        (side * (hall.bayHalf + half)) / 2,
        H / 2,
        front - 0.1,
        half - hall.bayHalf,
        H,
        0.2,
        PALETTE.wall,
        "concrete",
      );
  // The far wall: an emergency exit at the end of the walkway, so nobody far
  // into the hall has only the floor door to escape through, and a material
  // door for the trolleys that take the line's output on; its feed comes in
  // at the front, where the line starts. Both stay shut to visitors. Their places are design positions.
  const doors = [
    {
      x: 0,
      w: 1.8,
      h: 2.2,
      color: "#3f8a5a",
      title: "জরুরি বহির্গমন  /  Emergency exit",
      text: "Push bar, alarmed · keep the walkway clear · visitors leave by the floor door",
    },
    {
      x: Math.min(half - 4, half / 2 + 2),
      w: 4,
      h: 3.6,
      color: "#7c8c90",
      title: "মালামাল দরজা  /  Material door",
      text: "Trolleys take the line's output from here to the next process",
    },
  ];
  // Upper classrooms lead back to the protected stair and lift lobby.
  for (const door of floor.level
    ? []
    : hall.visitor || d.stackedLine
      ? doors.slice(0, 1)
      : doors) {
    solid(
      door.x,
      door.h / 2,
      north + 0.18,
      door.w,
      door.h,
      0.08,
      door.color,
      "metal",
    );
    const plate = sign(
      group,
      door.x,
      door.h + 0.55,
      north + 0.24,
      Math.max(3.4, door.w),
      0.6,
      label(door.title, door.text),
      { width: 620 },
    );
    plate.userData.use = () => ({ framing: plate });
    plate.userData.prompt = "Read: " + door.title.split("/").pop().trim();
    targets.push(plate);
  }
  if (hall.partitions)
    drawHallRooms(group, batch, hall, solid, collide, targets);
  batch.flush();
  // Every object on the floor carries its code, C1F1E1 (request 212).
  const floorCode = floor.code;
  for (const definition of hall.groups) {
    // Roof mounts sit under the slab above instead when the hall is stacked.
    const g =
      definition.overhead && d.stackedLine && floor.id < d.last
        ? {
            ...definition,
            items: definition.items.map((item) => ({
              ...item,
              y:
                H + HALL_SLAB.y - (HALL_SLAB.thickness + definition.height) / 2,
            })),
          }
        : definition;
    const machinesOf = new T.Group();
    group.add(machinesOf);
    const office =
        g.furnishing || g.overhead || hall.visitor || hall.rooms?.length
          ? officeFurnishings(g)
          : null,
      own = new Batch(machinesOf),
      fine = new Batch(machinesOf);
    const exactPicks = new Map();
    for (const item of g.items) {
      own.owner = fine.owner = item;
      if (item.openShelf !== undefined) {
        // Raycast the rack itself so the open shelf has a usable opening.
        const rack = new T.Group();
        machinesOf.add(rack);
        const finish = new Batch(rack);
        equipmentPiece(finish, g, item);
        finish.flush();
        exactPicks.set(item, rack.children);
      } else if (office) office.draw(own, item);
      else if (g.equipment) equipmentPiece(own, g, item);
      else machine(own, fine, g, item);
    }
    own.flush();
    fine.flush(false);
    if (g.surfaceOnly) {
      for (const item of g.items) {
        const top = surfaceTop(g, item);
        collide(item.x, top / 2, item.z, g.length, top, g.width);
      }
      continue;
    }
    // Selecting one opens the information panel on it. Nothing hangs over
    // the machines: a real hall has no such boards.
    const restricted = hall.roomDoors?.some(
      (door) => door.section === g.section,
    );
    // Visitor controls can become available after the visitor arrives. Keep
    // their prompt and action live instead of freezing the initial journey
    // state when the floor is built.
    const visitorControl = hall.visitor && visitorJourney && visitorAction;
    const read = (item, notice) => ({
      subject: {
        code: objectCode(floorCode, item.n),
        name: g.name,
        floor: floor.id,
        section: g.section,
        count: g.count,
        size: [
          item.along === "x" ? g.length : g.width,
          g.height,
          item.along === "x" ? g.width : g.length,
        ],
        basis: g.basis === "maker" ? "maker's footprint" : "design",
        at: [d.x + item.x, base + (item.y ?? g.height / 2), d.z + item.z],
        drawn: machinesOf,
        item,
        notice,
      },
    });
    const visitorUse = (item) => {
      const practice = visitorJourney.prompt(g.name);
      return !practice && g.name !== "Walk-through metal detector"
        ? read(item)
        : read(item, visitorAction(g.name));
    };
    for (const item of g.items) {
      const wx = item.along === "x" ? g.length : g.width,
        wz = item.along === "x" ? g.width : g.length,
        y = item.y ?? g.height / 2,
        pick = office ? office.pick(item) : new T.Mesh(UNIT, PICK);
      if (exactPicks.has(item)) {
        for (const mesh of exactPicks.get(item)) {
          mesh.userData.use = read(item);
          mesh.userData.prompt = `${objectCode(floorCode, item.n)} · Read about the ${g.name.toLowerCase()}`;
          targets.push(mesh);
        }
        collide(item.x, y, item.z, wx, g.height, wz);
        continue;
      }
      if (!office) {
        pick.position.set(item.x, y, item.z);
        pick.scale.set(wx, g.height, wz);
      }
      if (g.overhead || restricted) {
        pick.userData.supportFloor = floor.id;
      }
      const code = objectCode(floorCode, item.n);
      pick.userData.use = () => read(item);
      const furniture = office && /sofa|bench|chair/i.test(g.name);
      pick.userData.prompt = furniture
        ? code + " · Sit on or inspect the " + g.name.toLowerCase()
        : code + " · Read about the " + g.name.toLowerCase();
      if (visitorControl) {
        pick.userData.prompt = () => {
          const practice = visitorJourney.prompt(g.name);
          return practice
            ? code + " · " + g.name + " · " + practice
            : code + " · Read about the " + g.name.toLowerCase();
        };
        pick.userData.use = () => visitorUse(item);
      }
      machinesOf.add(pick);
      targets.push(pick);
      if (g.kind !== "floor-mat") collide(item.x, y, item.z, wx, g.height, wz);
    }
  }
  const { work } = floorObjectsOf(floor, d);
  if (work.length) drawWorkObjects(group, targets, collide, work, floor.id);
  // Seen from inside behind a closed floor door (see campus-world).
  group.traverse((o) => o.layers.enable(1));
  return group;
}
