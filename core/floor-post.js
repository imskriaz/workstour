// What stands at every floor's security post. The six Offices doors have
// their own installed post (core/door-post.js); every other public floor gets
// the standard set, and the Offices get whatever of it they still lack.
import { FACADE_PLINTH, JUTE_WALL_DEPTH } from "./building-forms.js";
import { objectCode } from "./codes.js";
import { fullDoorPost } from "./door-post.js";
import { placeKind } from "./object-kinds.js";

// Posts without their own installed pieces number them from here, clear of
// the floor's machines and stations, which count up from one.
export const POST_FIRST_OBJECT = 901;

// Papers on the standard desk, and on the arrival desk whose own pieces stand
// elsewhere. Door-relative building metres; design values.
const PAPERS = {
  "entry-exit-log": { x: -4.255, z: 14.49 },
  "material-gate-pass": { x: -3.6, z: 14.33 },
  "exit-aisle-check-sheet": { x: -4.59, z: 14.29 },
  "incident-note": { x: -3.6, z: 14.5 },
};
const ARRIVAL_PAPERS = {
  "entry-exit-log": { x: -4.055, z: 14.65 },
  "material-gate-pass": { x: -4.31, z: 14.72 },
  "exit-aisle-check-sheet": { x: -3.66, z: 14.58 },
  "incident-note": { x: -4.49, z: 14.72 },
};
const SEATS = ["stool", "chair"];

// Floors fitted from the site standard take these in place of the Offices
// pieces. The longer torch lies along the desk's public edge.
const REFERENCED = {
  "guard-stool": ["plastic-stool"],
  "guard-torch": ["patrol-torch", { x: -3.9, z: 14.79 }],
  "emergency-key-box": ["break-glass-key-box"],
};

function referenced(piece) {
  const [kind, moved] = REFERENCED[piece.kind] ?? [];
  if (!kind) return piece;
  const { x, y, z, on, mount } = piece;
  const place = { x, z, ...(y !== undefined && { y }), ...moved };
  return placeKind(kind, {
    ...place,
    ...(on && { on }),
    ...(mount && { mount }),
  });
}

function standardSet(papers, standard) {
  const fitted = fullDoorPost().fixtures;
  const pieces = standard ? fitted.map(referenced) : fitted;
  for (const [kind, at] of Object.entries(papers))
    pieces.push(placeKind(kind, { ...at, on: "desk" }));
  return pieces;
}

const posts = new WeakMap();

// The installed post of a floor on a public campus, or null in the compact
// park, which has no register. `objects` are every piece at the door;
// `added` are those the floor's own door post does not already draw.
export function floorPostOf(floor, building) {
  if (!floor.campus) return null;
  if (posts.has(floor)) return posts.get(floor);
  const fitted = floor.doorPost?.fixtures ?? [];
  const arrival = fitted.some(({ form }) => form === "chair");
  const layout = arrival
    ? "offices-arrival"
    : fitted.length
      ? "offices"
      : "standard";
  const have = new Set(
    fitted.map(({ form }) => (SEATS.includes(form) ? "seat" : form + "")),
  );
  const names = new Set(fitted.map(({ kind }) => kind));
  const missing = standardSet(
    arrival ? ARRIVAL_PAPERS : PAPERS,
    layout === "standard",
  ).filter(
    ({ kind, form }) =>
      !names.has(kind) && !(SEATS.includes(form) && have.has("seat")),
  );
  let next = fitted.length
    ? Math.max(...fitted.map(({ code }) => +code.split("E")[1])) + 1
    : POST_FIRST_OBJECT;
  const desk =
    fitted.find(({ form }) => form === "desk") ??
    missing.find(({ form }) => form === "desk");
  const added = missing.map((piece) =>
    Object.freeze({
      ...piece,
      code: objectCode(floor.code, next++),
      y: piece.on ? desk.size[1] : (piece.y ?? 0),
      z: piece.mount === "wall" ? wallZ(floor, building, piece) : piece.z,
    }),
  );
  const post = Object.freeze({
    layout,
    objects: Object.freeze([...fitted, ...added]),
    added: Object.freeze(added),
  });
  posts.set(floor, post);
  return post;
}

// Flush against the solid foot of the front wall, which the jute mill builds
// a little differently.
function wallZ(floor, building, { size }) {
  const hall = building.form?.hall;
  if (!hall)
    throw Error(`${floor.code} has no front wall for its emergency key box`);
  const wall = building.form.inherited ? JUTE_WALL_DEPTH : FACADE_PLINTH.depth;
  return hall.z1 + (wall + size[2]) / 2;
}
