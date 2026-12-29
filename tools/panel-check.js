import * as T from "three";

// Station-level component sweep. The first-person walkthrough separately checks
// reach, occlusion and the normal event path from a real visitor position.
export function checkPanels(inner, f) {
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    direction = new T.Vector3(0, 0, -1);
  for (const station of inner.stations) {
    const { actions, state, spec } = station;
    // A hand-work station, such as a jute grading point, has no control
    // panel; its work is checked where it is done.
    if (!actions) continue;
    const fail = (message) => {
      throw Error(f.code + " / " + spec.title + " / " + message);
    };
    const check = (condition, message) => {
      if (!condition) fail(message);
    };
    const use = (key, u = 0.5, v = 0.5) => {
      const object = actions[key];
      if (!object) fail("Missing " + key);
      inner.group.updateMatrixWorld(true);
      if (object.geometry.type === "PlaneGeometry") {
        const { width, height } = object.geometry.parameters;
        point.set((u - 0.5) * width, (0.5 - v) * height, 0);
        object.localToWorld(point);
      } else object.getWorldPosition(point);
      ray.set(point.clone().add(new T.Vector3(0, 0, 1.5)), direction);
      const hit = ray.intersectObject(object, false)[0];
      if (!hit) fail("No surface hit on " + key);
      if (["cp18", "presets"].includes(key)) {
        const meshes = [];
        inner.group.traverseVisible((node) => {
          if (node.isMesh) meshes.push(node);
        });
        const first = ray.intersectObjects(meshes, false)[0];
        if (first?.object !== object)
          fail("Key obstructed in front view " + key + " " + u + "," + v);
      }
      object.userData.use(hit);
      inner.step(1 / 60);
    };
    for (const key of ["cp18", "presets", "dial"]) {
      const control = actions[key];
      if (!control) continue;
      inner.group.updateMatrixWorld(true);
      const centre = control.getWorldPosition(new T.Vector3());
      const origin = new T.Vector3(
        centre.x + 0.12,
        inner.group.position.y + 1.61,
        centre.z + 1.65,
      );
      ray.set(origin, centre.clone().sub(origin).normalize());
      ray.far = origin.distanceTo(centre) + 0.07;
      const visible = [];
      inner.group.traverseVisible((node) => {
        if (node.isMesh) visible.push(node);
      });
      const hit = ray.intersectObjects(visible, false)[0];
      check(
        hit?.object === control,
        "Physical fascia obstructed / " +
          key +
          " / " +
          (hit?.object.name || "housing"),
      );
      ray.far = Infinity;
    }
    use("info");
    check(inner.targets[1].parent.visible, "Record did not open");
    use("info");
    if (actions.readout) use("readout");
    if (actions.guard) {
      use("guard");
      check(!state.open, "Live guard opened");
      use("stop");
      use("guard");
      check(!state.open, "Stopping released guard");
      use("isolate");
      use("lock");
      use("verify");
      check(!state.verified, "Stored energy verified");
      use("release");
      use("verify");
      use("guard");
      use("cassette");
      check(state.removed && state.open, "Service interlock failed");
      use("start");
      check(!state.running, "Started during service");
      use("cassette");
      use("guard");
      use("lock");
      use("isolate");
      use("start");
    }
    if (actions.start) {
      use("stop");
      check(!state.running, "Stop");
      use("start");
      use("estop");
      check(state.trip && !state.running, "E-stop");
      use("start");
      check(!state.running, "Latched restart");
      use("estop");
      use("start");
      check(state.running && !state.trip, "Manual reset and start");
      if (actions.screen) use("screen");
    } else if (actions.pedal) {
      use("powerOff");
      use("pedal");
      check(!state.running, "Pedal with power off");
      use("powerOn");
      use("pedal");
      check(state.running, "Pedal with power on");
      if (actions.cp18) {
        inner.step(2);
        use("cp18", 0.105, 0.31);
        check(state.pattern === "reverse", "Reverse pattern");
        use("cp18", 0.435, 0.72);
        use("cp18", 0.69, 0.72);
        check(state.stitches[1] === 4, "Segment edit");
        use("pedal");
        check(!state.running, "Pedal allowed during CP-18 setting");
        use("cp18", 0.565, 0.72);
        use("cp18", 0.29, 0.72);
        use("cp18", 0.105, 0.72);
        use("cp18", 0.87, 0.59);
        check(
          state.pattern === "overlap" && state.countView,
          "CP-18 production counter",
        );
      }
    } else if (actions.dial) {
      use("presets", 0.41, 0.726);
      check(state.program === 5, "Preset selection");
      use("dial");
      check(state.running, "Push selector to start");
      use("presets", 0.262, 0.486);
      check(state.program === 5, "Changed a running program");
      use("dial");
      use("dial");
      check(state.paused && !state.running, "Pause confirmation");
      use("dial");
      check(state.running && !state.paused, "Resume by pressing selector");
    } else if (actions.channel) {
      use("channel");
      check(state.channel === 1, "Instrument channel");
    } else if (actions.sample) {
      use("sample");
      check(state.sample, "Specimen placement");
      inner.step(3.2);
      check(state.sampleProgress === 1, "Sample did not finish");
      use("sample");
    } else if (actions.brake) {
      use("roll");
      check(!state.parked, "Locked caster moved");
      use("brake");
      use("roll");
      check(state.parked, "Caster failed to roll");
    } else check(spec.type === "observe", "Missing operator function");
  }
  return inner.stations.length;
}
