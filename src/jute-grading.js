import {
  dial,
  furnishJuteReceiving,
  gradingSheet,
  paper,
} from "./jute-receiving-art.js";
import { Group } from "three";
import { Batch, sign, label, text, solid, disposeGroup } from "./render-kit.js";
import { aabb } from "../core/boxes.js";
import { kindOf } from "../core/machine-kinds.js";
import { form } from "./stock.js";
import {
  gradingBenches,
  gradingBenchSize,
  meterButtons,
  meterStand,
  gradeSheet,
  gradingControls,
  probeMarks,
  startGrading,
  gradeAction,
} from "../shared/jute-grading.js";

export function createJuteGrading(group, floor, { saved, onSound }) {
  const batch = new Batch(group),
    stations = [],
    targets = [],
    boxes = [];
  const spec = { ...kindOf("jute-moisture"), title: floor.equipment[0] };
  const { rail, probe: probeControl } = gradingControls;
  const { width: benchWidth, depth: benchDepth } = gradingBenchSize;
  for (const [source, title] of floor.equipment.entries()) {
    const { x, z, readings: lot } = gradingBenches[source],
      root = new Group();
    root.position.set(x, 0, z);
    group.add(root);
    const b = new Batch(root);
    const footprint = aabb(x, 0.77, z, benchWidth, 1.55, benchDepth);
    boxes.push(footprint);
    for (const dx of [-1.12, 1.12])
      for (const dz of [-0.48, 0.48])
        b.box(dx, 0.45, dz, 0.065, 0.85, 0.065, "#52635c", "metal");
    b.box(0, 0.905, 0, benchWidth, 0.095, benchDepth, "#b59b72", "textile");
    form(b, "bale", -0.46, 0.954, -0.1, 0.85);
    // Loose fibre at the cut face gives the electrodes actual material to enter.
    for (let i = 0; i < 21; i++) {
      const xx = -0.876 + i * 0.041;
      b.beam(
        [xx, 1.31 + 0.025 * Math.cos(i), 0.212],
        [xx + 0.026, 1.38 + 0.04 * Math.sin(i), 0.252],
        0.013,
        i % 2 ? "#ae925c" : "#c7aa72",
        "raw-fibre",
      );
    }
    for (let i = 0; i < 3; i++) {
      const dx = 0.56 + i * 0.21;
      b.box(dx, 0.98, 0.35, 0.13, 0.045, 0.048, "#81664a", "textile");
      b.beam([dx, 0.98, 0.35], [dx, 0.98, 0.15], 0.014, "#66716c");
      b.beam([dx, 0.98, 0.15], [dx + 0.045, 1.015, 0.19], 0.014, "#66716c");
    }
    const state = startGrading(saved?.states?.[source]);
    const { length, width, height } = spec.envelope;
    const meter = new Group();
    meter.position.set(
      meterStand.x,
      meterStand.base + length / 2,
      meterStand.z,
    );
    root.add(meter);
    const housing = new Batch(meter);
    housing.box(0, 0, 0, width, length, height, "#666f6d", "enamel");
    housing.flush();
    const face = sign(
      meter,
      0,
      0,
      height / 2 + 0.0006,
      width,
      length,
      (c, w, h) => dial(c, w, h, state),
      { width: 320 },
    );
    const buttons = Object.entries(meterButtons).map(([action, cap]) => [
      action,
      solid(
        meter,
        "box",
        (cap.u - 0.5) * width,
        -length * 0.25,
        height / 2 + 0.002,
        width * 0.24,
        length * 0.17,
        0.004,
        cap.color,
      ),
    ]);
    const probes = [null, ...probeMarks].map((px) => {
      const assembly = new Group();
      root.add(assembly);
      const pin = new Batch(assembly);
      const seated = px !== null;
      const hx = px ?? 0.12,
        hy = seated ? 1.35 : 0.984,
        socket = seated ? 0.322 : 0.418,
        gripEnd = socket + 0.14;
      for (const dx of [-0.012, 0.012])
        pin.beam(
          [hx + dx, hy, socket - 0.1],
          [hx + dx, hy, socket],
          0.005,
          "#c7cac3",
        );
      pin.beam([hx, hy, socket], [hx, hy, socket + 0.026], 0.051, "#e2d9c1");
      pin.beam([hx, hy, socket + 0.026], [hx, hy, gripEnd], 0.046, "#605b50");
      const knots = [
        [hx, hy, gripEnd],
        [hx + 0.05, 1.02, 0.6],
        [0.12, 0.97, 0.57],
        [0.32, 0.976, 0.47],
        [0.45, 1.092, 0.28],
        [meterStand.x, meterStand.base + length, meterStand.z + height / 2],
      ];
      for (let j = 1; j < knots.length; j++)
        pin.beam(knots[j - 1], knots[j], 0.009, "#2e3633");
      pin.flush();
      return assembly;
    });
    const cell = new Group();
    meter.add(cell);
    const inside = new Batch(cell);
    inside.box(
      0,
      0.007,
      -height / 2 - 0.007,
      0.035,
      0.049,
      0.013,
      "#9d653b",
      "metal",
    );
    for (const dx of [-0.009, 0.009])
      inside.box(
        dx,
        0.034,
        -height / 2 - 0.007,
        0.009,
        0.006,
        0.009,
        "#c1c6bb",
        "metal",
      );
    inside.flush();
    sign(cell, 0, 0.008, -height / 2 - 0.014, 0.03, 0.017, label("9 V"), {
      width: 140,
      ry: Math.PI,
    });
    const rear = sign(
      meter,
      0,
      0,
      -height / 2 - 0.0006,
      width,
      length,
      (c, w, h) => {
        c.fillStyle = "#5d6460";
        c.fillRect(0, 0, w, h);
        if (state.compartment) {
          c.fillStyle = "#282e2d";
          c.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.76);
          text(c, "Close cover", w * 0.19, h * 0.82, w * 0.105, paper);
        } else {
          c.fillStyle = "#d8d2b8";
          c.fillRect(w * 0.18, h * 0.18, w * 0.64, h * 0.64);
          text(c, "BATTERY", w * 0.18, h * 0.56, w * 0.13, "#273931");
        }
      },
      { width: 320, ry: Math.PI },
    );
    const refresh = () => {
      face.userData.redraw();
      rear.userData.redraw();
      sheet.userData.redraw();
      service.userData.redraw();
      meter.rotation.y = state.reversed ? Math.PI : 0;
      cell.visible = state.compartment;
      probes.forEach((probe, index) => {
        probe.visible =
          !state.reversed &&
          index === (state.point === null ? 0 : state.point + 1);
      });
    };
    function control(plane, prompt, use) {
      if (floor.lessonEnabled === false) return;
      plane.userData.prompt = prompt;
      plane.userData.use = (hit) => {
        const result = use(hit);
        refresh();
        onSound?.("click", x, 1, z);
        return result;
      };
      targets.push(plane);
    }
    const sheet = sign(
      root,
      gradeSheet.x,
      gradeSheet.y,
      gradeSheet.z,
      gradeSheet.w,
      gradeSheet.h,
      gradingSheet(source, state),
      { width: 640 },
    );
    b.box(
      gradeSheet.x,
      gradeSheet.y,
      gradeSheet.z - 0.025,
      gradeSheet.w + 0.03,
      gradeSheet.h + 0.03,
      0.035,
      "#806f53",
      "textile",
    );
    b.box(
      gradeSheet.x,
      (0.954 + gradeSheet.y) / 2,
      gradeSheet.z - 0.03,
      0.06,
      gradeSheet.y - 0.954,
      0.05,
      "#806f53",
      "textile",
    );
    control(sheet, "Read or file the moisture entry", (hit) => {
      if (hit.uv.y > 0.24) return { framing: sheet };
      gradeAction(state, "file", lot);
      return { framing: sheet };
    });
    const guide = sign(
      root,
      rail.view,
      rail.y,
      rail.z,
      0.88,
      0.23,
      label(
        "View moisture meter",
        "White reads the bale  /  Red checks the battery",
      ),
      { width: 520 },
    );
    control(guide, "Look closely at the moisture meter", () => ({
      framing: state.reversed ? rear : face,
    }));
    control(face, "Look closely at the moisture meter", () => ({
      framing: face,
    }));
    for (const [action, button] of buttons)
      control(
        button,
        action === "read" ? "Read moisture regain" : "Test the battery",
        () => {
          gradeAction(state, action, lot);
          return { framing: face };
        },
      );
    control(
      rear,
      () =>
        state.compartment
          ? "Close the battery compartment"
          : "Open the battery compartment",
      () => {
        gradeAction(state, "cover", lot);
        return { framing: rear };
      },
    );
    const service = sign(
      root,
      rail.inspect,
      rail.y,
      rail.z,
      0.57,
      0.23,
      (c, w, h) =>
        label(
          state.reversed ? "Return meter" : "Inspect rear",
          state.reversed
            ? "Close cover, then reconnect"
            : "Unplug the electrode",
        )(c, w, h),
      { width: 360 },
    );
    control(service, "Turn the meter for inspection or use", () => {
      gradeAction(state, "inspect", lot);
      return { framing: state.reversed ? rear : face };
    });
    const sample = sign(
      root,
      rail.compare,
      rail.y,
      rail.z,
      0.81,
      0.23,
      label(
        "Compare purchase sample",
        "Check colour, length and fibre strength",
      ),
      { width: 440 },
    );
    control(sample, "Compare the purchase sample with the opened bale", () => {
      gradeAction(state, "compare", lot);
      return { framing: sheet };
    });
    guide.visible =
      service.visible =
      sample.visible =
        floor.lessonEnabled !== false;
    // The purchase sample is mounted on a card beside the exposed fibres.
    b.box(0.04, 0.965, 0.18, 0.24, 0.017, 0.41, paper, "textile");
    for (let j = 0; j < 9; j++) {
      const xx = -0.034 + j * 0.018;
      b.beam(
        [xx, 0.98, 0.03],
        [xx + 0.028 * Math.sin(j), 0.985, 0.32],
        0.011,
        "#b39b63",
        "raw-fibre",
      );
    }
    for (const [i, px] of probeMarks.entries()) {
      const point = sign(
        root,
        px,
        probeControl.y,
        probeControl.z,
        0.24,
        0.18,
        label("Probe " + "ABC"[i]),
        { width: 140 },
      );
      control(point, "Place the electrode at point " + "ABC"[i], () => {
        gradeAction(state, "probe", lot, i);
        return { framing: state.reversed ? rear : face };
      });
      point.visible = floor.lessonEnabled !== false;
    }
    refresh();
    b.flush();
    stations.push({
      spec: { ...spec, title },
      source,
      id: source,
      group: root,
      footprint,
      state,
      x,
      z,
    });
  }
  furnishJuteReceiving(group, batch, boxes, targets, floor);
  batch.flush();
  const states = stations.map((s) => s.state);
  return {
    group,
    boxes,
    targets,
    stations,
    states,
    step() {},
    snapshot: () => ({
      states: states.map((s) => ({ ...s, readings: [...s.readings] })),
    }),
    dispose: () => disposeGroup(group),
  };
}
