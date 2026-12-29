import { Matrix4, Quaternion, Vector3 } from "three";
import { ease } from "../core/math.js";

// Vertex on the centre of the upper lip of the visitor model.
export const GUARD_LIP_VERTEX = 515;
const upright = new Vector3(0, 1, 0),
  straightFinger = new Vector3(0, 1, 0),
  openThumb = new Vector3(-0.98, 0.2, 0),
  hold = new Vector3(0.057, 1.51, -0.126),
  talkYaw = (2 * Math.PI) / 3,
  lipToRadio = new Vector3(0, -0.09, 0.063).applyAxisAngle(upright, talkYaw),
  wristOffset = new Vector3(0.112, 0.058, -0.047),
  gripOrientation = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(
      new Vector3(0, 0, -1),
      new Vector3(-1, 0, 0),
      upright,
    ),
  );

function carry(lift) {
  return ease((lift - 0.14) / 0.86);
}

// These are rig design values. Lift the upright radio clear of the desktop
// before drawing it back. Use the same trajectory when setting it down.
export function radioPosition({ base, lift, heldAt }, out) {
  const raised = 0.124 * ease(lift / 0.31),
    moved = carry(lift);
  out.copy(base).lerp(hold, moved);
  const arc = Math.sin(Math.PI * moved);
  out.y += raised * (1 - moved) + 0.112 * arc;
  // The handset clears the guard's cheek before coming in to speak.
  out.z -= 0.11 * arc;
  if (heldAt) out.lerp(heldAt, ease((lift - 0.81) / 0.19));
  return out;
}

// The speaker starts facing the desk and turns toward the guard's mouth.
export function radioYaw({ lift }) {
  return talkYaw * ease((lift - 0.44) / 0.56);
}

// Direct each phalanx in the palm's coordinate system. The fingers curl
// around the case and the thumb travels along the PTT side.
const grip = {
  Index: [
    [0, 1, 0],
    [-0.72, 0.69, 0],
    [-1, -0.22, 0],
  ],
  Middle: [
    [0.04, 1, 0],
    [-0.76, 0.65, 0],
    [-0.77, -0.64, 0],
  ],
  Ring: [
    [0.08, 1, 0],
    [-0.72, 0.69, 0],
    [-0.98, -0.2, 0],
  ],
  Pinky: [
    [0.11, 1, 0],
    [-0.33, 0.94, 0],
    [-0.72, 0.69, 0],
  ],
  Thumb: [
    [-0.7, 0.71, 0.02],
    [-0.81, 0.13, -0.56],
    [-0.91, -0.3, -0.23],
  ],
};

export function guardRadioGrip(group, model, aim, reachWrist) {
  // The guard can already be at the door when the asset finishes loading.
  // Resolve the skin and head in the same frame before saving the lip point.
  group.updateWorldMatrix(true, false);
  model.updateMatrixWorld(true);
  const hand = model.getObjectByName("RightHand"),
    head = model.getObjectByName("Head"),
    skin = model.getObjectByName("visitor_1"),
    lip = head.worldToLocal(
      skin
        .getVertexPosition(GUARD_LIP_VERTEX, new Vector3())
        .applyMatrix4(skin.matrixWorld),
    ),
    digits = Object.entries(grip).flatMap(([name, directions]) =>
      directions.map((direction, i) => ({
        name,
        bone: model.getObjectByName(`RightHand${name}${i + 1}`),
        direction: new Vector3(...direction).normalize(),
      })),
    ),
    bones = [
      "Spine",
      "Head",
      "LeftArm",
      "LeftForeArm",
      "LeftHand",
      "RightArm",
      "RightForeArm",
    ]
      .map((name) => model.getObjectByName(name))
      .concat(
        hand,
        digits.map(({ bone }) => bone),
      ),
    saved = bones.map(() => new Quaternion());
  const yaw = new Quaternion(),
    palm = new Quaternion(),
    parent = new Quaternion(),
    rotation = new Quaternion(),
    delta = new Quaternion(),
    wrist = new Vector3(),
    heldAt = new Vector3(),
    elbowPole = new Vector3(),
    elbowAtDesk = new Vector3(),
    offset = new Vector3(),
    from = new Vector3(),
    to = new Vector3();
  let applied = false;

  return {
    restore() {
      if (applied) bones.forEach((bone, i) => bone.quaternion.copy(saved[i]));
      applied = false;
    },
    apply(pose) {
      if (pose.weight <= 0) return;
      bones.forEach((bone, i) => saved[i].copy(bone.quaternion));
      applied = true;
      // Bring an open hand around the side of the radio, line up the palm
      // across its face, then close the fingers just before the lift.
      const approach = ease(pose.weight / 0.64),
        align = ease((pose.weight - 0.64) / 0.23),
        close = ease((pose.weight - 0.87) / 0.13),
        bend = 1 - ease(pose.lift / 0.9);
      aim("Spine", 0.08 * bend, 1, -3.8 * bend);
      aim("LeftArm", -0.31, -1, 0.28);
      aim("LeftForeArm", -0.08, -0.98, 0.53);
      aim("LeftHand", 0, -1, 0.24);
      head.rotateX(-0.33 * bend);
      pose.heldAt = group
        .worldToLocal(head.localToWorld(heldAt.copy(lip)))
        .add(lipToRadio);
      yaw.setFromAxisAngle(upright, radioYaw(pose));
      offset.copy(wristOffset);
      offset.x += 0.131 * (1 - align);
      offset.y += 0.108 * (1 - align);
      offset.z -= 0.029 * (1 - close);
      radioPosition(pose, wrist).add(offset.applyQuaternion(yaw));
      reachWrist(
        "Right",
        wrist,
        elbowPole
          .set(0.13, -1, -0.78)
          .applyQuaternion(yaw)
          .lerp(
            elbowAtDesk.set(0.9, -1, 0.28 - 3.2 * carry(pose.lift)),
            1 - ease((pose.lift - 0.53) / 0.21),
          ),
      );
      hand.parent.getWorldQuaternion(parent).invert();
      group.getWorldQuaternion(rotation);
      palm.copy(rotation).multiply(yaw).multiply(gripOrientation);
      hand.quaternion.copy(parent).multiply(palm);
      hand.updateWorldMatrix(true, false);
      for (const { name, bone, direction } of digits) {
        bone.parent.getWorldQuaternion(parent).invert();
        to.copy(name === "Thumb" ? openThumb : straightFinger).lerp(
          direction,
          close,
        );
        if (name === "Thumb" && pose.pressed) to.y += 0.065;
        to.normalize().applyQuaternion(palm).applyQuaternion(parent);
        from
          .copy(bone.children[0].position)
          .normalize()
          .applyQuaternion(bone.quaternion);
        bone.quaternion.premultiply(delta.setFromUnitVectors(from, to));
      }
      if (approach < 1)
        bones.forEach((bone, i) =>
          bone.quaternion.slerp(saved[i], 1 - approach),
        );
    },
  };
}
