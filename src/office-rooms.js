import * as T from "three";
import { label, sign } from "./render-kit.js";

const FRAME = "#343e3b";
const WALL = "#e0ded2";
const FRAME_FACE = 0.065;
const PANE_PITCH = 1.65;
const LINTEL = 0.42;

function drawGlass(group, batch, { x, z, width, depth, height }) {
  const alongX = width > depth,
    span = alongX ? width : depth,
    thickness = alongX ? depth : width,
    frame = (offset, y, length, h) =>
      alongX
        ? batch.box(x + offset, y, z, length, h, thickness, FRAME, "metal")
        : batch.box(x, y, z + offset, thickness, h, length, FRAME, "metal");
  const pane = new T.Mesh(
    new T.PlaneGeometry(span - FRAME_FACE, height - FRAME_FACE),
    new T.MeshBasicMaterial({
      color: "#94b8b5",
      opacity: 0.17,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  pane.position.set(x, height / 2, z);
  if (!alongX) pane.rotation.y = Math.PI / 2;
  pane.userData.owned = true;
  group.add(pane);
  for (const y of [FRAME_FACE / 2, height - FRAME_FACE / 2])
    frame(0, y, span, FRAME_FACE);
  const bays = Math.ceil(span / PANE_PITCH);
  for (let i = 0; i <= bays; i++) {
    const offset = (span - FRAME_FACE) * (i / bays - 0.5);
    frame(offset, height / 2, FRAME_FACE, height - 2 * FRAME_FACE);
  }
}

export function drawHallRooms(group, batch, hall, solid, collide, targets) {
  for (const part of hall.partitions) {
    const { x, z, width, depth, height } = part;
    if (part.finish === "glass") {
      drawGlass(group, batch, part);
      collide(x, height / 2, z, width, height, depth);
    } else {
      solid(x, height / 2, z, width, height, depth, WALL, "concrete");
    }
  }
  for (const room of hall.rooms ?? []) {
    // Room entrances face the reception corridor. Put their signs on the
    // header so both the sign and frame stay clear of the walking opening.
    const { x, z, width } = room.entry;
    const front = hall.partitions.find(
      (part) => part.room === room.id && part.z === z,
    );
    if (!front)
      throw new Error(`No front partition for office room ${room.id}`);
    const y = front.height - LINTEL / 2;
    solid(x, y, z, width, LINTEL, front.depth, FRAME, "metal");
    const plate = sign(
      group,
      x,
      y,
      z + front.depth / 2 + 0.012,
      width * 0.91,
      LINTEL * 0.8,
      label(room.name),
      { width: 520 },
    );
    plate.userData.prompt = `Read the ${room.name.toLowerCase()} sign`;
    plate.userData.use = () => ({ framing: plate });
    targets.push(plate);
  }
}
