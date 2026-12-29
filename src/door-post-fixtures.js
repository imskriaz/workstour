import { Group, Vector3 } from "three";
import { boxesMeet } from "../core/boxes.js";
import { doorPostBox } from "../core/door-post.js";
import { steel } from "./door-post-desk.js";
import { floorPostObjects } from "./floor-post-scene.js";
import { objectForms } from "./object-forms.js";
import { entryPage, samplePage } from "./door-post-pages.js";
import { doorPostNotices, doorPostNoticeFaceZ } from "./door-post-notices.js";
import { DOOR_GUARD, registerStation } from "./guard-station.js";
import { registerPen } from "./register-pen.js";
import { postContact } from "./post-contact.js";
import { postFinish } from "./post-finish.js";
import { trainingHandset } from "./training-handset.js";
import { label, sign, solid } from "./render-kit.js";

// These are on the public side of the floor's door, including when the
// floor is locked. The meshes visitors see are also their selection targets.
export function doorPostFixtures(
  root,
  door,
  boxes,
  targets,
  floorRegister,
  radios,
) {
  const { f, d, y } = door;
  const fixtures = f.doorPost?.fixtures;
  // A floor without installed pieces of its own takes the standard post.
  if (!fixtures?.length) return floorPostObjects(root, door, boxes, targets);
  const register = floorRegister?.has(f.id) ? floorRegister : null;
  let stopRegister,
    handset,
    reading = false;
  // The wall already blocks walking behind the shallow cabinet.
  const ground = fixtures.filter((item) => !item.on && item.mount !== "wall");
  const obstacles = ground.map((item) => doorPostBox(item, door));
  for (const [i, box] of obstacles.entries()) {
    const occupied = [...boxes, ...obstacles.slice(0, i)];
    if (occupied.some((other) => boxesMeet(box, other)))
      throw Error(`${ground[i].code} has no clear space at the door post`);
  }
  boxes.push(...obstacles);
  const group = new Group();
  group.name = `${f.code} floor security post`;
  group.position.set(door.group ? 0 : d.x, y, door.group ? 0 : d.z);
  (door.group ?? root).add(group);
  const desk = fixtures.find(({ form }) => form === "desk");
  const chair = fixtures.find(({ form }) => form === "chair");
  const finish = chair ? postFinish() : null;
  const feet = chair && d.groundOnly ? [] : null;
  const arrival = d.groundOnly && d.registerSlug === "visitor-centre";
  const overview = label(
    `${f.code} · Floor security`,
    "Show your pass at the door reader",
  );
  // Floor-security identification plate on the wall, within reading reach
  // of the desk; its face stays clear of the guard and the door's travel.
  const plate = sign(
    group,
    // Leave the training sign visible beside the guard during the call.
    register && radios ? desk.x - 1.24 : desk.x,
    1.51,
    arrival ? doorPostNoticeFaceZ(d) : d.shell.hallHalfDepth + 0.24,
    1.45,
    0.38,
    overview,
  );
  plate.userData.prompt = "Read the floor security sign";
  const refresh = () => {
    if (!reading) plate.userData.redraw(handset?.message() ?? overview);
  };
  plate.userData.use = () => {
    reading = false;
    refresh();
    return { framing: plate };
  };
  plate.userData.dismiss = () => {
    reading = false;
    refresh();
  };
  targets.push(plate);
  for (const item of fixtures) {
    const { name, code } = item;
    const furniture = item === desk || item === chair;
    const liveBook = item.form === "register" && register;
    const portable =
      item.form === "radio" && register && radios ? new Group() : null;
    if (portable) {
      portable.name = code;
      portable.position.set(item.x, item.y, item.z);
      group.add(portable);
    }
    const target = (mesh) => {
      mesh.userData.title = `${code} · ${name}`;
      mesh.userData.prompt = portable
        ? `${code} · Watch the guard’s training radio check`
        : `${code} · Read about the ${name.toLowerCase()}`;
      mesh.userData.use = () => {
        if (portable) {
          if (handset.active || handset.request?.()) return { overview: true };
          reading = true;
          plate.userData.redraw(
            label("Training radio · " + code, "Guard busy. Try again shortly."),
          );
          return { framing: plate };
        }
        if (liveBook) {
          liveBook.open(f.id, door.pen?.view);
          return { framing: plate };
        }
        return {
          subject: {
            code,
            name,
            registeredAs: item.registeredAs,
            floor: f.id,
            section: "floor-security",
            size: item.size,
            basis: item.basis,
            use: item.note,
            at: new Vector3(d.x + item.x, y + item.y, d.z + item.z),
          },
        };
      };
      targets.push(mesh);
    };
    const put = (shape, x, y, z, width, height, depth, tint, surface) => {
      const mesh = solid(
        portable ?? group,
        shape,
        portable ? x : item.x + x,
        portable ? y : item.y + y,
        portable ? z : item.z + z,
        width,
        height,
        depth,
        tint,
      );
      if (furniture) {
        if (surface !== "plain") finish?.(mesh, tint === steel);
        if (y === height / 2) feet?.push(mesh);
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      target(mesh);
      return mesh;
    };
    const page = (height, width, depth) => {
      let leaf;
      if (item.pen) {
        const post = {
          x: d.x + DOOR_GUARD.post.x,
          y,
          z: d.z + DOOR_GUARD.post.z,
        };
        door.pen = registerPen(
          group,
          item,
          target,
          registerStation(door, post),
          { size: [width, depth], z: d.z + item.z, floor: f.id },
          liveBook,
          () => leaf.userData.redraw(),
        );
      }
      const draw = liveBook
        ? (c, w, h) => entryPage(c, w, h, f.code, liveBook.rows(f.id), door.pen)
        : samplePage;
      leaf = sign(group, item.x, item.y + height, item.z, width, depth, draw);
      leaf.rotation.x = -Math.PI / 2;
      target(leaf);
      if (liveBook)
        stopRegister = liveBook.listen((floor) => {
          if (floor === f.id) leaf.userData.redraw();
        });
    };
    const button = objectForms[item.form](item, put, page);
    if (portable) {
      handset = trainingHandset(portable, button, refresh);
      radios.set(f.id, handset);
    }
  }
  if (feet) postContact(group, [desk, chair], feet);
  // The rest of the post, after the pieces its own post installs.
  floorPostObjects(root, door, boxes, targets);
  if (arrival) doorPostNotices(group, targets, d, f.code, plate);
  if (!door.pen) return stopRegister;
  return () => {
    stopRegister?.();
    door.pen.dispose();
  };
}
