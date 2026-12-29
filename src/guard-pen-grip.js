import { Matrix4, Quaternion, Vector3 } from "three";
import { REGISTER_PEN } from "../core/door-post.js";

// These values fit the visitor GLB. Local +y follows the fingers and the
// thumb is on +z. The palm turns with the pen from the holder to the page.
const up = new Vector3(0, 1, 0),
  side = new Vector3(1, 0, 0),
  thumbward = new Vector3(-1, 0, 0),
  forward = new Vector3(0, 0, -1),
  palmAtHolder = new Quaternion()
    .setFromRotationMatrix(
      new Matrix4().makeBasis(
        new Vector3().crossVectors(forward, thumbward),
        forward,
        thumbward,
      ),
    )
    .premultiply(new Quaternion().setFromAxisAngle(side, -0.35)),
  penInPalm = new Vector3(-0.034, 0.1285, 0.04);

// Index and thumb pinch the shaft. The middle finger supports it from
// below while the ring and little finger curl clear of the writing area.
const digits = {
  Index: [
    [-0.04, 0.97, -0.24],
    [-0.86, 0.5, -0.06],
    [-0.4, -0.83, 0.39],
  ],
  Middle: [
    [-0.35, 0.92, 0.17],
    [-0.95, 0.09, 0.29],
    [-0.37, -0.75, 0.55],
  ],
  Ring: [
    [-0.1, 0.99, -0.04],
    [-0.73, 0.42, 0.53],
    [-0.3, -0.95, 0.03],
  ],
  Pinky: [
    [-0.14, 0.98, -0.12],
    [-0.58, 0.6, 0.54],
    [-0.22, -0.94, 0.25],
  ],
  Thumb: [
    [-0.65, 0.6, 0.466],
    [-0.424, 0.897, 0.12],
    [0.25, 0.96, 0.1],
  ],
};
const openThumb = new Vector3(-0.67, 0.48, 0.57).normalize(),
  openFinger = new Vector3(-0.06, 1, 0).normalize();

export function guardPenGrip(model, hand) {
  const joints = Object.entries(digits)
    .flatMap(([name, directions]) =>
      directions.map((direction, i) => ({
        bone: model.getObjectByName(`RightHand${name}${i + 1}`),
        closed: new Vector3(...direction).normalize(),
        open: name === "Thumb" ? openThumb : openFinger,
        rest: new Quaternion(),
      })),
    )
    .filter(({ bone }) => bone?.children[0]?.isBone);
  const rotation = new Quaternion(),
    palm = new Quaternion(),
    parent = new Quaternion(),
    swing = new Quaternion(),
    from = new Vector3(),
    to = new Vector3(),
    offset = new Vector3();
  let applied = false;

  return {
    place({ tip, axis, grip }, wrist) {
      rotation.setFromUnitVectors(up, axis).multiply(palmAtHolder);
      offset.copy(penInPalm).applyQuaternion(rotation);
      wrist
        .copy(tip)
        .addScaledVector(axis, REGISTER_PEN.gripOffset)
        .sub(offset);
      // Approach from the side so the open hand clears the upright cap.
      wrist.x += 0.048 * (1 - grip);
      return rotation;
    },
    curl(grip, weight) {
      if (weight <= 0) return;
      applied = true;
      hand.getWorldQuaternion(palm);
      for (const { bone, open, closed, rest } of joints) {
        rest.copy(bone.quaternion);
        bone.parent.getWorldQuaternion(parent).invert();
        to.copy(open).lerp(closed, grip).normalize();
        to.applyQuaternion(palm).applyQuaternion(parent);
        from
          .copy(bone.children[0].position)
          .normalize()
          .applyQuaternion(bone.quaternion);
        bone.quaternion
          .premultiply(swing.setFromUnitVectors(from, to))
          .slerp(rest, 1 - weight);
      }
    },
    restore() {
      if (applied)
        for (const { bone, rest } of joints) bone.quaternion.copy(rest);
      applied = false;
    },
  };
}
