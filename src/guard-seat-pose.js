import { Matrix4, Quaternion, Vector3 } from "three";
import { ease } from "../core/math.js";
import { guardPenGrip } from "./guard-pen-grip.js";

// Rig design values in metres, fitted to the D01 guard's visitor GLB.
const pelvisAboveSeat = 0.098;
const pelvisForwardOfCentre = 0.03;
const ankle = { halfStance: 0.16, height: 0.0725, depth: -0.08 };

export function guardSeatPose(
  group,
  model,
  bones,
  aim,
  reachJoint,
  reachWrist,
) {
  const rootRotation = new Quaternion(),
    parentRotation = new Quaternion(),
    orientation = new Quaternion(),
    spinalRest = new Quaternion(),
    pitch = new Quaternion(),
    matrix = new Matrix4(),
    lateral = new Vector3(1, 0, 0),
    palmX = new Vector3(),
    palmY = new Vector3(0, 0, -1),
    palmZ = new Vector3(),
    hips = new Vector3(),
    knee = new Vector3(),
    thigh = new Vector3(),
    foot = new Vector3(),
    wrist = new Vector3(),
    penWrist = new Vector3(),
    pole = new Vector3();
  const sides = ["Left", "Right"].map((side, i) => {
    const sign = i * 2 - 1,
      boot = bones[side + "Foot"],
      hand = bones[side + "Hand"];
    if (!boot || !hand) return null;
    return {
      side,
      sign,
      boot,
      hand,
      thighName: side + "UpLeg",
      kneeName: side + "Leg",
      footName: side + "Foot",
      bootAt: new Vector3(),
      wristAt: new Vector3(),
      kneePole: new Vector3(),
      elbowPole: new Vector3(),
      bootRotation: new Quaternion(),
      handRotation: new Quaternion(),
      flatBoot: boot
        .getWorldQuaternion(new Quaternion())
        .premultiply(group.getWorldQuaternion(rootRotation).invert()),
      flatPalm: new Quaternion().setFromRotationMatrix(
        matrix.makeBasis(palmX.set(0, sign, 0), palmY, palmZ.set(-sign, 0, 0)),
      ),
      fingers: ["Index", "Middle", "Ring", "Pinky", "Thumb"]
        .flatMap((name, n) =>
          [1, 2, 3].map((joint) => ({
            bone: model.getObjectByName(`${side}Hand${name}${joint}`),
            rest: new Quaternion(),
            spread: name === "Thumb" ? -sign * 0.49 : sign * (n - 1) * 0.055,
            drop: name === "Thumb" ? 0.08 : -(joint - 1) * 0.03 - 0.025,
          })),
        )
        .filter(({ bone }) => bone),
    };
  });
  if (sides.some((side) => !side)) return null;
  const penGrip = guardPenGrip(model, sides[1].hand);

  function rotateInGroup(bone, localRotation, animated, progress) {
    bone.parent.getWorldQuaternion(parentRotation).invert();
    orientation.copy(rootRotation).multiply(localRotation);
    bone.quaternion
      .copy(animated)
      .slerp(orientation, progress)
      .premultiply(parentRotation);
  }

  let posedFingers = false;
  return {
    restore() {
      penGrip.restore();
      if (!posedFingers) return;
      for (const { fingers } of sides)
        for (const { bone, rest } of fingers) bone.quaternion.copy(rest);
      posedFingers = false;
    },
    apply({
      seatWeight,
      seatOffset,
      seatHeight,
      reviewWeight,
      left,
      right,
      pen,
    }) {
      if (seatWeight <= 0) return;
      const settle = ease(seatWeight),
        plant = ease(seatWeight / 0.19),
        reach = ease(reviewWeight),
        shift = Math.sin(settle * Math.PI),
        // Lean further over the far line of the book and reach around the
        // upright holder so the elbow keeps some bend in both positions.
        penReach = pen
          ? reach * (0.08 + 0.08 * ease((pen.axis.y - 0.9) / 0.1))
          : 0;
      group.getWorldQuaternion(rootRotation);
      for (const limb of sides) {
        group.worldToLocal(limb.boot.getWorldPosition(limb.bootAt));
        group.worldToLocal(limb.hand.getWorldPosition(limb.wristAt));
        limb.boot.getWorldQuaternion(limb.bootRotation);
        limb.hand.getWorldQuaternion(limb.handRotation);
        group.worldToLocal(bones[limb.thighName].getWorldPosition(thigh));
        group.worldToLocal(bones[limb.kneeName].getWorldPosition(knee));
        limb.kneePole.copy(knee).sub(thigh);
        group.worldToLocal(bones[limb.side + "Arm"].getWorldPosition(thigh));
        group.worldToLocal(bones[limb.side + "ForeArm"].getWorldPosition(knee));
        limb.elbowPole.copy(knee).sub(thigh);
      }

      // Keep the root at the standing clearance point. Bring the hips back
      // over the seat while the spine counterbalances above the planted feet.
      const pelvis = bones.Hips;
      group.worldToLocal(pelvis.getWorldPosition(hips));
      hips.x *= 1 - settle;
      hips.y += (seatHeight + pelvisAboveSeat - hips.y) * settle;
      hips.z += (seatOffset - pelvisForwardOfCentre - hips.z) * settle;
      pelvis.position.copy(
        pelvis.parent.worldToLocal(group.localToWorld(hips)),
      );
      pelvis.updateMatrixWorld(true);
      spinalRest.copy(bones.Spine.quaternion);
      aim(
        "Spine",
        0,
        1,
        -0.19 * settle - 0.56 * reach - 0.56 * shift - penReach,
      );
      bones.Spine.quaternion.slerp(spinalRest, 1 - plant);
      bones.Head.rotateX(-0.11 * settle - 0.19 * reach);

      for (const limb of sides) {
        const { side, sign, boot, hand } = limb;
        foot.set(sign * ankle.halfStance, ankle.height, ankle.depth);
        foot.lerp(limb.bootAt, 1 - plant);
        pole.set(sign * 0.12, 0, -1).lerp(limb.kneePole, 1 - plant);
        reachJoint(limb.thighName, limb.kneeName, limb.footName, foot, pole);
        rotateInGroup(boot, limb.flatBoot, limb.bootRotation, plant);

        const withPen = side === "Right" && pen;
        const target = side === "Left" ? left : right;
        // Start above the lap. Lift the fingers over the front edge of the
        // desk before lowering the hands to the book and the pen holder.
        const flat = pitch
          .setFromAxisAngle(lateral, -0.04)
          .multiply(limb.flatPalm);
        wrist.set(sign * 0.21, 0.725, 0.021);
        if (withPen) {
          flat.slerp(penGrip.place(pen, penWrist), reach);
          wrist.lerp(penWrist, reach);
        } else {
          wrist.lerp(
            penWrist.set(target.x, target.y + 0.028, target.z + 0.181),
            reach,
          );
        }
        wrist.y += 0.135 * Math.sin(reach * Math.PI);
        wrist.lerp(limb.wristAt, 1 - settle);
        pole.set(sign * 0.62, -1, 0.23).lerp(limb.elbowPole, 1 - settle);
        reachWrist(side, wrist, pole);
        rotateInGroup(hand, flat, limb.handRotation, settle);
        const open = ease(reach / 0.48);
        if (open <= 0) continue;
        if (withPen) {
          penGrip.curl(pen.grip, open);
          continue;
        }
        posedFingers = true;
        for (const { bone, rest, spread, drop } of limb.fingers) {
          rest.copy(bone.quaternion);
          aim(bone, spread, drop, -1);
          bone.quaternion.slerp(rest, 1 - open);
        }
      }
    },
  };
}
