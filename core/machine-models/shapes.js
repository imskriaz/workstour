// The words a machine model is written in. Metres, in the machine's own
// frame: x to the operator's right, y up from the floor, z towards the
// operator.
//
// A model is a list of parts, each named as the note for that machine names
// it (core/notes/), so that a step of the flow can light the part that does
// it. A part is made of pieces, may move with the main shaft, and says which
// way it is lifted out when the machine is taken apart.
import { createRegistry } from "../kernel.js";

export const box = (at, size, tint, surface = "enamel", turn) => ({
  shape: "box",
  at,
  size,
  tint,
  surface,
  turn,
});
export const rounded = (at, size, tint, surface = "enamel") => ({
  ...box(at, size, tint, surface),
  shape: "rounded",
});
// A round bar or drum: its axis, diameter and length.
const ALONG = { x: [0, 0, Math.PI / 2], y: undefined, z: [Math.PI / 2, 0, 0] };
export const round = (axis, at, diameter, length, tint, surface = "metal") => ({
  shape: "cyl",
  at,
  size: [diameter, length, diameter],
  tint,
  surface,
  turn: ALONG[axis],
});
// A thread, a belt or a rod from one point to another.
export const line = (from, to, diameter, tint, surface = "metal") => ({
  shape: "cyl",
  from,
  to,
  size: [diameter, 0, diameter],
  tint,
  surface,
});

// How a part moves, for a main shaft at angle `a` (needle bar highest at 0):
//   turn     about its axis, `ratio` turns for each turn of the shaft
//   slide    `travel` along its axis, highest at `phase`
//   swing    through `angle` about its axis at `pivot`, highest at `phase`
//   carry    a feed dog's way round: `rise` up and `travel` along z
//   advance  forward by `travel` in each turn, while the feed dog is up
const MOTIONS = ["turn", "slide", "swing", "carry", "advance"];
const AXES = { x: 0, y: 1, z: 2 };

export function pose(motion, a) {
  const move = [0, 0, 0],
    turn = [0, 0, 0];
  if (!motion) return { move, turn };
  const { kind, axis, ratio = 1, travel = 0, rise = 0, phase = 0 } = motion,
    i = AXES[axis ?? "y"],
    c = Math.cos(a * ratio - phase);
  if (kind === "turn") turn[i] = a * ratio;
  if (kind === "slide") move[i] = (travel / 2) * c;
  if (kind === "swing") turn[i] = (motion.angle / 2) * c;
  if (kind === "carry") {
    move[1] = (rise / 2) * Math.cos(a - phase);
    move[2] = (-travel / 2) * Math.sin(a - phase);
  }
  if (kind === "advance") {
    // Half a turn moving on, half a turn waiting for the needle.
    const turnPart = ((((a - phase) / (2 * Math.PI) + 0.25) % 1) + 1) % 1,
      share = Math.min(turnPart * 2, 1);
    move[2] = -travel * ((1 - Math.cos(share * Math.PI)) / 2);
  }
  return { move, turn };
}

const finite = (v) =>
  Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

export const machineModels = createRegistry("machine model", (model) => {
  if (!model.names?.every((n) => n instanceof RegExp))
    throw Error("names must list the register names it serves");
  if (!finite(model.size)) throw Error("size must be three lengths");
  if (typeof model.basis !== "string" || !model.basis)
    throw Error("basis must say where its sizes come from");
  // When in one turn of the shaft each step of the note's flow begins.
  let last = -1;
  for (const { step, from } of model.moments ?? []) {
    if (!step || !(from > last && from < 1))
      throw Error(`moment "${step}" is out of its order in the turn`);
    last = from;
  }
  const seen = new Set();
  for (const part of model.parts) {
    if (!part.name || seen.has(part.name))
      throw Error(`part "${part.name}" has no name of its own`);
    seen.add(part.name);
    if (!part.pieces?.length) throw Error(`${part.name} has no pieces`);
    for (const piece of part.pieces) {
      const placed = piece.from ? [piece.from, piece.to] : [piece.at];
      if (!placed.every(finite) || !finite(piece.size))
        throw Error(`${part.name} has a piece out of place`);
      if (piece.repeat) {
        const { count, step, start } = piece.repeat;
        if (
          !Number.isInteger(count) ||
          count < 1 ||
          !(step > 0) ||
          !Number.isFinite(step) ||
          !Number.isFinite(start)
        )
          throw Error(`${part.name} has an invalid linear repeat`);
      }
    }
    if (part.motion && !MOTIONS.includes(part.motion.kind))
      throw Error(`${part.name} moves in an unknown way`);
    const validStage = ([start, finish]) =>
      start >= 0 && finish <= 1 && start < finish;
    if (part.stage && (!part.apart || !validStage(part.stage)))
      throw Error(`${part.name} has invalid separation timing`);
    if (
      part.exit &&
      (!part.stage ||
        !validStage(part.exit) ||
        part.exit[0] < part.stage[1] ||
        !Number.isFinite(part.exit[2]))
    )
      throw Error(`${part.name} has an invalid exit`);
    if (part.apart && !finite(part.apart))
      throw Error(`${part.name} is lifted out to nowhere`);
  }
});
export const part = (name, pieces, more = {}) => ({ name, pieces, ...more });
export const modelFor = (name) =>
  machineModels.all().find(({ names }) => names.some((p) => p.test(name))) ??
  null;
