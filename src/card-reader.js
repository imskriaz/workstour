// A proximity card reader on the wall beside a controlled door, and the tap
// that a visitor makes on it: the card is carried from the hand to the reader,
// the reader answers with its light, and only then does the door act.
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { ID_CARD } from "../core/identity.js";
import { READER, TAP } from "../core/door-reader.js";

export { READER, TAP } from "../core/door-reader.js";

// The reader and the tap. Design values: a wall reader about the size of a
// switch plate, mounted at 1.2 m, within reach standing or seated; the times
// are those of an unhurried tap. None was measured from an installed reader.
const bodyGeometry = new BoxGeometry(READER.width, READER.height, READER.depth),
  lightGeometry = new BoxGeometry(READER.width * 0.62, 0.012, 0.004),
  markGeometry = new BoxGeometry(0.034, 0.034, 0.002),
  bodyMaterial = new MeshStandardMaterial({ color: "#1f2629", roughness: 0.5 }),
  markMaterial = new MeshStandardMaterial({ color: "#59666b", roughness: 0.6 });

// A reader facing along its own +z. `stand` is where a visitor stands to use
// it, in the same coordinates as the reader's parent.
export function cardReader(parent, x, y, z, { ry = 0, stand } = {}) {
  const reader = new Group();
  reader.name = "Card reader";
  reader.position.set(x, y + READER.mount, z);
  reader.rotation.y = ry;
  const body = new Mesh(bodyGeometry, bodyMaterial),
    mark = new Mesh(markGeometry, markMaterial),
    light = new Mesh(
      lightGeometry,
      new MeshStandardMaterial({ roughness: 0.4 }),
    );
  body.name = "Card reader";
  mark.position.set(0, -0.012, READER.depth / 2);
  light.position.set(0, READER.height * 0.34, READER.depth / 2);
  mark.raycast = light.raycast = () => {};
  reader.add(body, mark, light);
  parent.add(reader);
  function show(state) {
    reader.userData.state = state;
    light.material.color.set(READER.light[state]);
    light.material.emissive.set(READER.light[state]);
    light.material.emissiveIntensity = state === "idle" ? 0.5 : 1.6;
  }
  show("idle");
  reader.userData.show = show;
  reader.userData.stand = stand;
  reader.userData.body = body;
  reader.userData.dispose = () => light.material.dispose();
  return reader;
}

const ease = (t) => t * t * (3 - 2 * t);

// The card in the visitor's hand while it is presented. `colour` is the
// ribbon colour, which the holder shares.
export function createCardTap(scene, colour) {
  const card = new Group(),
    holder = new Mesh(
      new BoxGeometry(
        ID_CARD.holder.width,
        ID_CARD.holder.height,
        ID_CARD.holder.depth,
      ),
      new MeshStandardMaterial({ color: colour, roughness: 0.6 }),
    ),
    face = new Mesh(
      new BoxGeometry(ID_CARD.width, ID_CARD.height, ID_CARD.depth),
      new MeshStandardMaterial({ color: "#f4f1e4", roughness: 0.55 }),
    );
  card.name = "ID card in hand";
  face.position.z = -ID_CARD.depth;
  holder.raycast = face.raycast = () => {};
  card.add(holder, face);
  card.visible = false;
  scene.add(card);
  const at = new Vector3(),
    goal = new Vector3(),
    out = new Vector3(),
    turn = new Quaternion();
  let run = null,
    lit = null,
    clock = 0,
    taps = 0,
    last = null;
  return {
    get active() {
      return Boolean(run);
    },
    // Where the card is now, in the world, for the hand that carries it.
    point: at,
    // For the browser audits: how many taps have been read, and the last answer.
    report: () => ({ active: Boolean(run), taps, last }),
    // Present the card to `reader`. `hand()` gives the resting hand in the
    // world; `granted` is what the reader will answer; `read(granted)` is
    // called once, when the card has been read.
    start(reader, hand, granted, read) {
      if (run) return false;
      run = { reader, hand, granted, read, t: 0, done: false };
      card.visible = true;
      return true;
    },
    update(dt) {
      clock += dt;
      if (lit && clock >= lit.until) {
        lit.reader.userData.show("idle");
        lit = null;
      }
      if (!run) return;
      run.t += dt;
      const { reader, t } = run,
        { out: reach, hold, back } = TAP;
      reader.getWorldQuaternion(turn);
      out.set(0, 0, 1).applyQuaternion(turn);
      reader
        .getWorldPosition(goal)
        .addScaledVector(out, READER.depth / 2 + ID_CARD.readRange);
      const k =
        t < reach
          ? ease(t / reach)
          : t < reach + hold
            ? 1
            : 1 - ease(Math.min(1, (t - reach - hold) / back));
      at.lerpVectors(run.hand(), goal, k);
      card.position.copy(at);
      card.quaternion.copy(turn);
      if (!run.done && t >= reach + hold * 0.4) {
        run.done = true;
        taps++;
        last = run.granted ? "granted" : "refused";
        reader.userData.show(last);
        lit = { reader, until: clock + READER.answer };
        run.read(run.granted);
      }
      if (t >= reach + hold + back) {
        run = null;
        card.visible = false;
      }
    },
    dispose() {
      run = null;
      card.removeFromParent();
      holder.geometry.dispose();
      holder.material.dispose();
      face.geometry.dispose();
      face.material.dispose();
    },
  };
}
