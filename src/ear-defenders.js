import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";

// Ear defenders on a figure, after the neckband pattern: the band runs behind
// the head rather than over it, so they are worn with a hard hat, a cap or
// nothing. "on" covers the ears, as on a production floor; "neck" lets them
// hang round the neck, as in the yard; "none" is before they are issued.
// Every size and position is a design value set by eye on the park's bodies,
// not taken from one maker's drawing.
export const EAR_DEFENDERS = Object.freeze({
  cup: Object.freeze({ radius: 0.037, depth: 0.032 }),
  band: Object.freeze({ tube: 0.0065 }),
  // Below the top of the head to the middle of the ear, and the ear's half
  // spacing before the body's head width is applied, in metres.
  ear: Object.freeze({ drop: 0.122, half: 0.08, back: 0.012 }),
  // Where they hang round the neck: below the neck point, half spacing and
  // how far forward of it.
  neck: Object.freeze({ drop: 0.035, half: 0.072, forward: 0.035 }),
  states: Object.freeze(["none", "neck", "on"]),
});

const cupMaterial = new MeshStandardMaterial({
    color: "#e1b12c",
    roughness: 0.5,
  }),
  bandMaterial = new MeshStandardMaterial({ color: "#26292b", roughness: 0.6 });

// One pair: two cups whose axis runs across the head, and a half-round band
// behind, centred on the point between the cups.
function pair(half) {
  const { cup, band } = EAR_DEFENDERS,
    group = new Group(),
    cupShape = new CylinderGeometry(
      cup.radius,
      cup.radius,
      cup.depth,
      18,
    ).rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const mesh = new Mesh(cupShape, cupMaterial);
    mesh.position.x = side * (half + cup.depth / 2);
    group.add(mesh);
  }
  // The torus's upper half, turned flat and behind.
  const strap = new Mesh(
    new TorusGeometry(half + cup.depth / 2, band.tube, 6, 20, Math.PI).rotateX(
      -Math.PI / 2,
    ),
    bandMaterial,
  );
  group.add(strap);
  group.traverse((node) => {
    if (node.isMesh) node.receiveShadow = true;
  });
  return group;
}

// Fit a pair to a loaded model: one over the ears, riding with the head, and
// one round the neck, riding with the chest. `head` is the body's head fit
// (top, z, w) and `neck` its lanyard neck point (share of height, z).
export function fitEarDefenders(model, { head, neck }) {
  const { ear, neck: hang } = EAR_DEFENDERS,
    headBone = model.getObjectByName("Head"),
    chestBone =
      model.getObjectByName("Neck") ?? model.getObjectByName("Spine2") ?? model,
    overEars = pair(ear.half * head.w),
    roundNeck = pair(hang.half);
  overEars.name = "Ear defenders, worn";
  roundNeck.name = "Ear defenders, round the neck";
  overEars.position.set(0, head.top - ear.drop, head.z - ear.back);
  roundNeck.position.set(
    0,
    neck[1] * head.top - hang.drop,
    neck[2] + hang.forward,
  );
  // Hanging, the cups tip forward off the collar bones.
  roundNeck.rotation.x = 0.5;
  for (const [pairOf, bone] of [
    [overEars, headBone],
    [roundNeck, chestBone],
  ]) {
    pairOf.visible = false;
    model.add(pairOf);
    (bone ?? model).attach(pairOf);
  }
  return {
    set(state) {
      if (!EAR_DEFENDERS.states.includes(state))
        throw Error(`No ear defender state "${state}"`);
      overEars.visible = state === "on";
      roundNeck.visible = state === "neck";
    },
  };
}
