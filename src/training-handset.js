import { Vector3 } from "three";
import { radioPosition, radioYaw } from "./guard-radio-pose.js";
import { label } from "./render-kit.js";

const messages = {
  approach: "Guard approaching the desk",
  pickup: "Picking up the handset",
  lift: "Hold the radio upright",
  talk: "Press to talk · “Radio check”",
  listen: "Release · Control replies “Clear”",
  lower: "Lowering the handset",
  replace: "Returning it to the desk",
  return: "Guard returning to the door",
};

// Keep the original pick targets outside the actor's hierarchy. A visible
// handset is still equipment even when the guard has it in hand.
export function trainingHandset(handset, button, refresh) {
  const rest = handset.position.clone(),
    buttonX = button.position.x,
    point = new Vector3();
  let stage = null;
  function dock() {
    handset.position.copy(rest);
    handset.rotation.y = 0;
    button.position.x = buttonX;
  }
  return {
    request: null,
    get active() {
      return stage !== null;
    },
    message: () =>
      stage && label("Training radio · " + handset.name, messages[stage]),
    // Echo the two lines that are hard to read on a distant wall sign.
    caption(visitor) {
      if (stage !== "talk" && stage !== "listen") return null;
      handset.getWorldPosition(point);
      return Math.hypot(visitor.x - point.x, visitor.z - point.z) < 5
        ? messages[stage]
        : null;
    },
    show(next) {
      stage = next;
      if (stage === "return") dock();
      refresh();
    },
    move(group, pose) {
      if (!pose.lift) return dock();
      group.localToWorld(radioPosition(pose, point));
      handset.position.copy(handset.parent.worldToLocal(point));
      handset.rotation.y = radioYaw(pose);
      // The simulated switch travels half of its 2 mm projection.
      button.position.x = buttonX + (pose.pressed ? button.scale.x / 4 : 0);
    },
    reset() {
      stage = null;
      dock();
      refresh();
    },
    sample() {
      return (
        stage && {
          stage,
          position: handset.getWorldPosition(point).toArray(),
          pressed: button.position.x > buttonX,
        }
      );
    },
  };
}
