import { Vector3 } from "three";
import { DESIGN_VALUE, objectBox, objectKinds } from "../core/object-kinds.js";
import { recordPageFor } from "../core/record-pages.js";
import { workObjectEntries } from "../core/floor-objects.js";
import { placeObject } from "./object-model.js";

// `about` adds what the scene alone knows: how many the register has, and
// the floor it stands on.
export function drawFloorObject(group, targets, item, about = {}, floor) {
  const mesh = placeObject(group, item.kind, item);
  mesh.name = item.code;
  mesh.castShadow = objectKinds.get(item.kind).mount === "floor";
  mesh.receiveShadow = true;
  mesh.userData.title = `${item.code} · ${item.name}`;
  mesh.userData.prompt = `${item.code} · Read about the ${item.name.toLowerCase()}`;
  const { registeredAs, size, basis } = objectKinds.get(item.kind);
  const page = recordPageFor(item.kind, item.recordVariant);
  mesh.userData.use = () => ({
    subject: {
      code: item.code,
      name: item.name,
      registeredAs: item.registeredAs ?? registeredAs[0],
      section: item.section,
      size: item.size ?? size,
      basis: basis === DESIGN_VALUE ? "design" : basis.model,
      use: item.note,
      holds: item.stock
        ? `${item.stock} ${item.stockLabel ?? "tags in this tray"}`
        : item.units && `${item.units} of ${about.count} in the register`,
      page,
      at: mesh.localToWorld(new Vector3(0, (item.size ?? size)[1] / 2, 0)),
      mesh,
      floor,
      ...about,
    },
  });
  if (floor !== undefined) mesh.userData.supportFloor = floor;
  targets.push(mesh);
  // A page or pane belongs to the same selectable object as the body.
  for (const part of mesh.children) {
    part.userData = { ...mesh.userData };
    targets.push(part);
  }
}

export function drawWorkObjects(group, targets, collide, work, floor) {
  const counts = new Map(
    workObjectEntries(work).map(({ section, name, category, count }) => [
      JSON.stringify([section, category, name]),
      count,
    ]),
  );
  for (const item of work) {
    const { mount, category, walkable } = objectKinds.get(item.kind);
    if (mount === "floor" && !walkable) {
      const { x0, x1, y0, y1, z0, z1 } = objectBox(item);
      collide(item.x, (y0 + y1) / 2, item.z, x1 - x0, y1 - y0, z1 - z0);
    }
    const count = counts.get(
      JSON.stringify([item.section, category, item.registeredAs ?? item.name]),
    );
    drawFloorObject(group, targets, item, { count }, floor);
  }
}
