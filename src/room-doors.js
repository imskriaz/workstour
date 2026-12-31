import { aabb, inside } from "../core/boxes.js";
import { roomAccessDecision } from "../core/room-access.js";
import { divisionOf, H } from "../shared/campus.js";
import { label, sign, solid } from "./render-kit.js";

// Training model only. Dimensions in metres and timing in seconds are design values.
export const DOOR = {
  head: 2.35,
  slide: 0.8,
  hold: 4,
  clearance: 0.45,
  cueHeight: 1.65,
  readerHeight: 1.32,
  readerOffset: 0.18,
};

function install(group, targets, floor, door) {
  const { x, z, side, section, width, height, depth, access } = door;
  const band = floor.bands.find((b) => b.id === section);
  if (!band || band.access !== access)
    throw Error(floor.code + " has inconsistent access for " + section);
  const building = divisionOf(floor.id),
    y = floor.level * H;
  const half = width / 2,
    face = (-side * Math.PI) / 2,
    outside = x - (side * depth) / 2;
  const box = aabb(
    building.x + x,
    y + DOOR.head / 2,
    building.z + z,
    depth,
    DOOR.head,
    width,
  );
  const name = band.name.split(":")[0];
  const enabled = band.readerEnabled === true;
  const part = (px, py, pz, w, h, d, color) =>
    solid(group, "box", px, py, pz, w, h, d, color);
  part(
    x,
    (height + DOOR.head) / 2,
    z,
    depth,
    height - DOOR.head,
    width,
    "#c4ccca",
  );
  part(x, DOOR.head, z, depth + 0.035, 0.09, width, "#31474d");
  const header = sign(
    group,
    outside - side * 0.008,
    DOOR.head + 0.35,
    z,
    width * 0.91,
    0.44,
    label(name, enabled ? "Staff card required" : "Staff only"),
    { ry: face },
  );
  const leaves = [-1, 1].map((dir) => {
    const leaf = part(
      x,
      DOOR.head / 2,
      z + (dir * half) / 2,
      0.066,
      DOOR.head - 0.06,
      half,
      "#738e92",
    );
    const seam = part(
      x,
      DOOR.head / 2,
      z + dir * 0.014,
      0.078,
      DOOR.head - 0.06,
      0.028,
      "#293d43",
    );
    const exit = sign(
      group,
      x + side * 0.037,
      DOOR.readerHeight,
      leaf.position.z,
      half * 0.65,
      0.24,
      label("Exit", "Keep clear", "#146248"),
      { ry: -face, width: 320 },
    );
    const cue = enabled
      ? sign(
          group,
          x - side * 0.037,
          DOOR.cueHeight,
          leaf.position.z,
          half * 0.76,
          0.26,
          label("Staff card", "Reader"),
          { ry: face, width: 384 },
        )
      : null;
    return { dir, leaf, seam, exit, cue };
  });
  let state = "locked",
    open = 0,
    hold = 0,
    visitor;
  const activate = (object, prompt, use) => {
    Object.assign(object.userData, { prompt, use, supportFloor: floor.id });
    targets.push(object);
  };
  let screen;
  function status(next) {
    if (next === state) return;
    state = next;
    const approved = next === "open" || next === "opening";
    const message = approved
      ? next === "open"
        ? "Enter"
        : "Opening"
      : next === "denied"
        ? "Denied"
        : next === "closing"
          ? "Closing"
          : "Scan card";
    const color = approved ? "#146248" : "#812e26";
    for (const { cue } of leaves)
      cue?.userData.redraw(
        label(
          next === "locked" ? "Staff card" : message,
          approved ? "Keep clear" : "Reader",
          color,
        ),
      );
    screen?.userData.redraw(label(message, "STAFF", color, "#f9df9a"));
    header.userData.redraw(
      label(
        name,
        approved
          ? "Access granted"
          : next === "denied"
            ? "Access denied - staff card required"
            : enabled
              ? "Staff card required"
              : "Staff only",
        color,
      ),
    );
  }
  function use() {
    if (!visitor || Math.abs(visitor.y - y) > 0.3) return;
    const dz = Math.abs(visitor.z - building.z - z);
    const fromRoom = (visitor.x - building.x - x) * side > 0;
    // The far side of another partition is never an exit from this room.
    if (fromRoom && dz > half + 0.5) return;
    const admitted =
      fromRoom ||
      (enabled &&
        roomAccessDecision(access, { staffCard: band.staffCard }).granted);
    if (!admitted) {
      if (!open) status("denied");
      return;
    }
    hold = DOOR.hold;
    status(open === 1 ? "open" : "opening");
  }
  for (const { leaf, seam, exit, cue } of leaves) {
    if (cue) activate(cue, "Present staff card for " + name, use);
    activate(exit, "Exit " + name, use);
    for (const object of [leaf, seam])
      activate(
        object,
        () =>
          visitor && (visitor.x - building.x - x) * side > 0
            ? "Exit " + name
            : "Present staff card for " + name,
        use,
      );
  }
  activate(header, "Read the " + name + " sign", () => ({ framing: header }));
  if (enabled) {
    const rz = z + half + DOOR.readerOffset;
    const reader = solid(
      group,
      "rounded",
      outside - side * 0.034,
      DOOR.readerHeight,
      rz,
      0.068,
      0.35,
      0.26,
      "#17292d",
    );
    screen = sign(
      group,
      outside - side * 0.071,
      DOOR.readerHeight,
      rz,
      0.23,
      0.16,
      label("Scan card", "STAFF", "#812e26"),
      { ry: face, width: 256 },
    );
    for (const object of [reader, screen])
      activate(object, "Present staff card for " + name, use);
  } else {
    // Even with practice disabled a visitor cannot walk through the locked door.
    for (const { leaf, seam } of leaves)
      for (const object of [leaf, seam]) {
        object.userData.prompt = "Staff only";
        object.userData.use = () => {
          if (visitor && (visitor.x - building.x - x) * side > 0) use();
        };
      }
  }
  return {
    block: () => (open === 1 ? null : box),
    snapshot: () => ({ section, side, open, state }),
    step(dt, player) {
      visitor = player;
      if (state === "locked" || state === "denied") return;
      if (state === "open") {
        if (
          player &&
          Math.abs(player.y - y) < 0.3 &&
          inside(player.x, player.z, box, DOOR.clearance)
        )
          hold = DOOR.hold;
        else hold -= dt;
        if (hold > 0) return;
        status("closing");
      }
      open = Math.max(
        0,
        Math.min(1, open + (state === "closing" ? -dt : dt) / DOOR.slide),
      );
      for (const { dir, leaf, seam, exit, cue } of leaves) {
        const travel = dir * half * open;
        leaf.position.z = z + (dir * half) / 2 + travel;
        exit.position.z = leaf.position.z;
        if (cue) cue.position.z = leaf.position.z;
        seam.position.z = z + dir * 0.014 + travel;
      }
      if (!open) status("locked");
      else if (open === 1) status("open");
    },
  };
}

export function createRoomDoors(group, targets, floor, doors) {
  const installed = doors.map((door) => install(group, targets, floor, door));
  return {
    blocks: () => installed.map((d) => d.block()).filter(Boolean),
    snapshot: () => installed.map((d) => d.snapshot()),
    step(dt, player) {
      for (const d of installed) d.step(dt, player);
    },
  };
}
