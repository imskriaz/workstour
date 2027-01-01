import * as T from "three";
import { GATEHOUSE } from "../core/world.js";
import { ID_CARD } from "../core/identity.js";
import { sign, label } from "./render-kit.js";

// What the receptionist hands a visitor over the counter: a visitor card on
// its ribbon and a pair of ear defenders, laid out on a tray. Spinning and
// weaving floors are loud enough to need hearing protection, and a Bangladesh
// mill issues it at the gate with the pass. The kit's contents and every size
// here are design values, not measured from one factory's own issue.
export const GATE_KIT = Object.freeze({
  tray: Object.freeze({ width: 0.42, height: 0.025, depth: 0.3 }),
  // The counter top the tray rests on, from the gatehouse counter.
  counterTop: 1.145,
  cup: Object.freeze({ radius: 0.045, height: 0.04 }),
  band: Object.freeze({ radius: 0.075, tube: 0.008 }),
  tent: Object.freeze({ width: 0.3, height: 0.1 }),
});

const plastic = "#2f4f5c",
  cupColour = "#e1b12c",
  bandColour = "#26292b",
  cardFace = "#f4f1e6";

// The tray at the reception counter of the gate at `gate`. Selecting any part
// of it collects the kit once: the contents leave the tray, the tent card
// says so, and `hooks.kit()` lets the engine announce it.
export function gateKit(root, targets, gate, { ribbon, kit } = {}) {
  const { tray, counterTop, cup, band, tent } = GATE_KIT,
    x = gate.x + GATEHOUSE.kit.x,
    z = gate.z + GATEHOUSE.kit.z,
    group = new T.Group(),
    contents = new T.Group(),
    material = (color) =>
      new T.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.02 }),
    part = (parent, geometry, color, px, py, pz) => {
      const mesh = new T.Mesh(geometry, material(color));
      mesh.position.set(px, py, pz);
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
  group.position.set(x, counterTop, z);
  group.name = "Visitor kit tray";
  group.add(contents);
  root.add(group);
  const base = part(
    group,
    new T.BoxGeometry(tray.width, tray.height, tray.depth),
    plastic,
    0,
    tray.height / 2,
    0,
  );
  const top = tray.height + 0.002;
  // The card lies flat, its ribbon coiled beside it.
  part(
    contents,
    new T.BoxGeometry(ID_CARD.width, ID_CARD.depth, ID_CARD.height),
    cardFace,
    -0.12,
    top + ID_CARD.depth / 2,
    0.03,
  );
  part(
    contents,
    new T.BoxGeometry(ID_CARD.width, ID_CARD.depth + 0.001, 0.018),
    ribbon,
    -0.12,
    top + ID_CARD.depth / 2,
    -0.005,
  );
  const coil = part(
    contents,
    new T.TorusGeometry(0.05, ID_CARD.ribbon.width / 3, 4, 20),
    ribbon,
    -0.12,
    top + 0.004,
    -0.06,
  );
  coil.rotation.x = Math.PI / 2;
  // Ear defenders: two cups joined by a headband, lying on the tray.
  for (const side of [-1, 1])
    part(
      contents,
      new T.CylinderGeometry(cup.radius, cup.radius * 0.92, cup.height, 18),
      cupColour,
      0.07 + side * band.radius,
      top + cup.height / 2,
      0.02,
    );
  const headband = part(
    contents,
    new T.TorusGeometry(band.radius, band.tube, 6, 18, Math.PI),
    bandColour,
    0.07,
    top + cup.height * 0.6,
    0.02,
  );
  headband.rotation.x = -Math.PI / 2;
  // A tent card at the back of the tray names it from the visitor's side.
  const words = (issued) =>
    issued
      ? label("Kit issued", "Card and ear defenders")
      : label("Visitor kit  /  ভিজিটর কিট", "Pass and ear defenders");
  const card = sign(
    root,
    x,
    counterTop + tent.height / 2 + 0.01,
    z - tray.depth / 2,
    tent.width,
    tent.height,
    words(false),
    { width: 300 },
  );
  let issued = false;
  const selectable = [base, card, ...contents.children];
  for (const mesh of selectable) {
    mesh.userData.title = "Visitor pass and safety kit";
    mesh.userData.prompt = () =>
      issued
        ? "Your pass and ear defenders are issued"
        : "Collect your visitor pass and ear defenders";
    mesh.userData.use = () => {
      if (issued) return;
      issued = true;
      contents.visible = false;
      card.userData.redraw(words(true));
      for (const gone of contents.children)
        targets.splice(targets.indexOf(gone), 1);
      kit?.();
    };
    targets.push(mesh);
  }
  return {
    get issued() {
      return issued;
    },
  };
}
