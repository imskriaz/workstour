// Draws the pieces of a floor's post that its own installed door post does
// not (core/floor-post.js), from the shared models. Each is selected at its
// own shape, and those standing on the floor take part in collision.
import { Group } from "three";
import { boxesMeet } from "../core/boxes.js";
import { doorPostBox } from "../core/door-post.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { drawFloorObject } from "./floor-objects-scene.js";

export function floorPostObjects(root, door, boxes, targets) {
  const { f, d, y } = door;
  const { post } = floorObjectsOf(f, d);
  if (!post?.added.length) return;
  const ground = post.added.filter((item) => !item.on && item.mount !== "wall");
  for (const item of ground) {
    const box = doorPostBox(item, door);
    if (boxes.some((other) => boxesMeet(box, other)))
      throw Error(`${item.code} has no clear space at the door post`);
    boxes.push(box);
  }
  // Inside the building's own group a post is hidden along with its distant
  // building; a scene without one (a test) takes it at the root.
  const holder = door.group ?? root;
  const group = new Group();
  group.name = `${f.code} floor post objects`;
  group.position.set(door.group ? 0 : d.x, y, door.group ? 0 : d.z);
  holder.add(group);
  for (const item of post.added)
    drawFloorObject(group, targets, item, { floor: f.id });
}
