import { aabb } from "./boxes.js";
import { FACADE_ENTRY_HALF_WIDTH, FACADE_PLINTH } from "./building-forms.js";
import { objectCode } from "./codes.js";
import { objectKinds, placeKind } from "./object-kinds.js";

// Training stationery at the visitor-centre post, in metres.
export const REGISTER_PEN = Object.freeze({
  name: "Red writing pen and desk holder",
  count: 1,
  basis: "design",
  radius: 0.005,
  length: 0.14,
  gripOffset: 0.035,
});

const guardStool = Object.freeze(seatOf("guard-stool"));
export const WOODEN_GUARD_CHAIR = Object.freeze(seatOf("guard-chair"));

// A seat as a post lists it: the kind, without where it stands.
function seatOf(id) {
  const seat = placeKind(id);
  delete seat.note;
  return { ...seat, size: Object.freeze(seat.size) };
}

// Khaki clothing and dark trim follow Ekram Sweaters, Bangladesh, p. 15.
export const KHAKI_GUARD_UNIFORM = "khaki";

export function floorSecurityPost(seat = guardStool) {
  return {
    name: "Floor security post, one on every floor",
    id: "floor-security",
    perFloor: true,
    equipment: [[seat.registeredAs, 1]],
    kind: "safety",
    machines: [
      ["Door access card reader", 1],
      ["Two-way radio handset", 1],
    ],
  };
}

export function furnishedDoorPost(seat = guardStool) {
  const post = floorSecurityPost(seat);
  const furniture = post.equipment[0][0],
    register = "Floor entry register";
  return {
    ...post,
    desktopItems: [[register, 1]],
    // The placement and companion pieces are design values.
    fixtures: [
      placeKind("guard-desk", { registeredAs: furniture, x: -4.1, z: 14.52 }),
      {
        ...seat,
        size: [...seat.size],
        x: -4.9,
        z: 13.85,
        note: objectKinds.get(seat.kind).use,
      },
      placeKind("floor-entry-register", { x: -3.9, z: 14.55, on: "desk" }),
      placeKind("two-way-radio", { x: -4.45, z: 14.47, on: "desk" }),
    ],
  };
}

export function fullDoorPost(seat) {
  const post = furnishedDoorPost(seat);
  const detector = "Hand-held metal detector, floor";
  const portableSet = "Torch and whistle";
  const keyBox = "Emergency exit key box";
  post.desktopItems.push([detector, 1], [portableSet, 1]);
  post.wallItems = [[keyBox, 1]];
  // The envelopes follow the named models. These positions are design values.
  post.fixtures.push(
    placeKind("metal-detector", { x: -4.16, z: 14.29, on: "desk" }),
    placeKind("guard-torch", { x: -4.55, z: 14.68, on: "desk" }),
    placeKind("guard-whistle", { x: -4.26, z: 14.77, on: "desk" }),
    placeKind("emergency-key-box", { x: -5.58, y: 0.84, mount: "wall" }),
  );
  return post;
}

// The arrival post has a working register. Keep the seat and open book
// aligned, with the handset on the approach side and the inspection tools
// on the far edge. Positions are design values in building metres.
export function arrivalDoorPost() {
  const post = fullDoorPost(WOODEN_GUARD_CHAIR);
  post.guardUniform = KHAKI_GUARD_UNIFORM;
  const writingX = -4.39;
  const layout = {
    desk: {
      z: 14.65,
      style: "panelled",
      formBasis:
        "Ekram Sweaters factory profile, p. 15 and Vertex SMETA report, p. 90, Bangladesh. Panel details and dimensions are design values.",
    },
    chair: {
      x: writingX,
      z: 13.51,
      reviewSeat: true,
      note: "The guard sits here to review entries and exits.",
    },
    register: { x: writingX, z: 14.47, pen: REGISTER_PEN },
    radio: { x: -3.87, z: 14.6 },
    detector: { x: -3.84, z: 14.865 },
    torch: { x: -4.49, z: 14.87 },
    whistle: { x: -4.2, z: 14.87 },
  };
  for (const item of post.fixtures) Object.assign(item, layout[item.form]);
  return post;
}

export function doorPostOf(section, building, floorCode, line = building.line) {
  const { id, name, kind, fixtures, guardUniform } = section;
  if (!fixtures) return { id, name, kind };
  if (guardUniform !== undefined && guardUniform !== KHAKI_GUARD_UNIFORM)
    throw Error(`${floorCode} has an unknown guard uniform: ${guardUniform}`);
  const last = line?.groups.at(-1)?.items.at(-1)?.n;
  if (!Number.isInteger(last))
    throw Error(`${floorCode} cannot number its door post fixtures`);
  const byForm = new Map(),
    registered = new Set(
      [
        ...section.machines,
        ...section.equipment,
        ...(section.desktopItems ?? []),
        ...(section.wallItems ?? []),
      ].map(([name]) => name),
    );
  const installed = fixtures.map((fixture, index) => {
    const {
      form,
      name,
      registeredAs = name,
      on,
      mount,
      x,
      y = 0,
      z,
      size,
    } = fixture;
    const support = byForm.get(on);
    const wall = mount === "wall" ? building.form?.hall : null;
    if (
      byForm.has(form) ||
      !registered.has(registeredAs) ||
      ![x, y, wall ? wall.z1 : z].every(Number.isFinite) ||
      !Array.isArray(size) ||
      size.length !== 3 ||
      size.some((n) => !Number.isFinite(n) || n <= 0) ||
      (form === "chair" &&
        (!Number.isFinite(fixture.seatHeight) ||
          fixture.seatHeight <= 0 ||
          fixture.seatHeight >= size[1] ||
          !Number.isFinite(fixture.backInset) ||
          fixture.backInset < 0 ||
          fixture.backInset >= size[2] ||
          !Number.isFinite(fixture.upperSlatTopGap) ||
          fixture.upperSlatTopGap <= 0 ||
          fixture.upperSlatTopGap >= size[1])) ||
      (form === "radio" &&
        (!Number.isFinite(fixture.bodyHeight) ||
          fixture.bodyHeight <= 0 ||
          fixture.bodyHeight >= size[1] ||
          typeof fixture.bodyBasis !== "string" ||
          !fixture.bodyBasis.trim())) ||
      (mount ? !wall || on || !fitsPlinth(wall, x, y, size) : y !== 0) ||
      (on &&
        (!support ||
          Math.abs(x - support.x) + size[0] / 2 > support.size[0] / 2 ||
          Math.abs(z - support.z) + size[2] / 2 > support.size[2] / 2))
    )
      throw Error(`${floorCode} has an invalid door post fixture: ${name}`);
    const item = {
      ...fixture,
      size: [...size],
      code: objectCode(floorCode, last + 1 + index),
      y: support ? support.y + support.size[1] : y,
      z: wall ? wall.z1 + (FACADE_PLINTH.depth + size[2]) / 2 : z,
    };
    byForm.set(form, item);
    return item;
  });
  return {
    id,
    name,
    kind,
    fixtures: installed,
    ...(guardUniform && { guardUniform }),
  };
}

function fitsPlinth(wall, x, y, [width, height]) {
  return (
    x - width / 2 >= wall.x0 &&
    x + width / 2 <= wall.x1 &&
    Math.abs(x) - width / 2 >= FACADE_ENTRY_HALF_WIDTH &&
    y >= 0 &&
    y + height <= FACADE_PLINTH.height
  );
}

export function doorPostBox({ x, y, z, size: [width, height, depth] }, door) {
  return aabb(
    door.d.x + x,
    door.y + y + height / 2,
    door.d.z + z,
    width,
    height,
    depth,
  );
}
