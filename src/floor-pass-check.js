import { Vector3 } from "three";

// Design values for the glance down at the reader and the nod to the visitor.
// Neither changes the guard's stance or delays the door.
const GLANCE = { duration: 0.4, pitch: 0.12 };
const NOD = { duration: 0.7, pitch: 0.29 };

export function floorPassCheck(group) {
  const focus = new Vector3();
  const { position, userData } = group;
  let time = 0;
  let stage = null;

  function clear() {
    stage = null;
    delete userData.passCheckPitch;
  }

  return {
    get stage() {
      return stage;
    },
    start(reader) {
      reader.getWorldPosition(focus);
      time = 0;
      stage = "reader";
    },
    clear,
    step(dt, visitorYaw, turn) {
      time += dt;
      if (time >= GLANCE.duration + NOD.duration - 1e-9) {
        clear();
        turn(visitorYaw, dt);
        return;
      }
      const looking = time < GLANCE.duration - 1e-9,
        pose = looking ? GLANCE : NOD,
        elapsed = looking ? time : Math.max(0, time - GLANCE.duration);
      stage = looking ? "reader" : "acknowledge";
      turn(
        looking
          ? Math.atan2(position.x - focus.x, position.z - focus.z)
          : visitorYaw,
        dt,
      );
      userData.passCheckPitch =
        pose.pitch * Math.sin((Math.PI * elapsed) / pose.duration) ** 2;
    },
  };
}
