import { createRoomDoors } from "./room-doors.js";
import * as T from "three";
import { Batch, sign, label, disposeGroup } from "./render-kit.js";
import { divisionOf } from "../shared/campus.js";
import {
  LINE_FLOOR_FINISH,
  LINE_HALL,
  bandFrontOf,
  lineHallOf,
} from "../core/line-layout.js";
import { PALETTE } from "./line-machines.js";

// What a production hall adds when its floor is entered. The hall itself,
// its walls and every machine of the line belong to the building
// (src/line-hall.js) and stay drawn from outside; the floor adds the inner
// face of the front wall round the floor door and the section signs. The crew are placed by
// src/floor-people.js. No teaching models stand here: the machines a
// visitor meets are the line's own.

// The standard storey's front wall: its inner face either side of the floor
// door, and the lintel over it (core/world.js SHELL).
const FRONT = { z: 12.845, pier: 20.3, pierX: 11.85, door: 3.4, head: 4.61 };
// A section sign hung over the walkway, in metres: above head height and
// below the light fittings, a little ahead of the band's first machine.
// Design values.
const BAND_SIGN = { y: 3.3, width: 2.9, height: 0.7, ahead: 0.6 };
// The buying office gives these sections their own reception and room signs.
const OFFICE_ROOMS = new Set(["reception-and-showroom", "meeting-rooms"]);

export function createLineFloor(f, { cutaway = false } = {}) {
  const group = new T.Group(),
    b = new Batch(group),
    targets = [],
    boxes = [];
  const lining = "#deddd2",
    height = cutaway ? 0.85 : 5.16;
  for (const x of [-FRONT.pierX, FRONT.pierX])
    b.box(x, height / 2, FRONT.z, FRONT.pier, height, 0.1, lining, "concrete");
  if (!cutaway)
    b.box(0, FRONT.head, FRONT.z, FRONT.door, 1.19, 0.1, lining, "concrete");
  // One floor finish over the whole hall, and on it the walkway lines from
  // the floor door to the far wall: a mill keeps its main aisle painted and
  // clear.
  const hall = lineHallOf(divisionOf(f.id), f),
    edge = LINE_HALL.aisle / 2,
    office = hall.rooms?.length > 0;
  b.box(
    0,
    LINE_FLOOR_FINISH.y,
    (hall.front + hall.north) / 2,
    2 * hall.half - 0.3,
    LINE_FLOOR_FINISH.thickness,
    hall.front - hall.north - 0.3,
    PALETTE.floor,
    "concrete",
  );
  for (const x of [-edge, edge])
    b.box(
      x,
      0.041,
      (hall.front + hall.north) / 2,
      0.12,
      0.017,
      hall.front - hall.north - 1,
      "#e7c16b",
    );
  const sectionSign = (x, z, name, description) => {
    const plate = sign(
      group,
      x,
      BAND_SIGN.y,
      z,
      BAND_SIGN.width,
      BAND_SIGN.height,
      label(name),
      { width: 720 },
    );
    plate.userData.use = () => ({ framing: plate });
    plate.userData.prompt = description ? `${name}. ${description}` : name;
    targets.push(plate);
  };
  if (office) {
    sectionSign(
      0,
      hall.visitorAisle.z,
      "← Reception   |   Review rooms →",
      "Staff work areas straight ahead",
    );
  }
  // A floor several sections share: over the walkway where each section's
  // band begins, a sign facing the door with its
  // name, as a mill hangs its department signs. Its place in the flow shows
  // when the mouse rests on it.
  for (const [n, band] of (f.bands ?? []).entries()) {
    if (office && OFFICE_ROOMS.has(band.id)) continue;
    const front = bandFrontOf(hall, band.id);
    if (front === null || (office && front >= hall.visitorAisle.z)) continue;
    sectionSign(
      0,
      Math.min(hall.front - 1, front + BAND_SIGN.ahead),
      band.name,
      band.access
        ? band.readerEnabled === false
          ? "Staff only"
          : `Staff card required · ${band.accessNote ?? "Authorised staff only."}`
        : office
          ? ""
          : `Section ${n + 1} of ${f.bands.length}`,
    );
  }
  const roomDoors =
    !cutaway && hall.roomDoors
      ? createRoomDoors(group, targets, f, hall.roomDoors)
      : null;
  b.flush();
  return {
    programme: f.programme,
    group,
    boxes,
    targets,
    stations: [],
    states: [],
    roomDoors,
    step(dt, time, player) {
      roomDoors?.step(dt, player);
    },
    snapshot: () => ({ states: [] }),
    dispose: () => disposeGroup(group),
  };
}
