import * as T from "three";
import { stationCode } from "../core/codes.js";
import { Batch, solid, sign, text, wrap } from "./render-kit.js";
import { isSewingHead } from "../shared/station-forms.js";
import { operate } from "./safety.js";
import { instrument, meterSpec } from "./instruments.js";

const ink = "#233638",
  ivory = "#e3e5db",
  green = "#287552";
const round = (c, x, y, r, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
};
const segmentMasks = [119, 36, 93, 109, 46, 107, 123, 37, 127, 111];
const segments = [
  [0.12, 0, 0.72, 0],
  [0, 0.12, 0, 0.9],
  [0.83, 0.12, 0.83, 0.9],
  [0.12, 1, 0.72, 1],
  [0, 1.12, 0, 1.9],
  [0.83, 1.12, 0.83, 1.9],
  [0.12, 2, 0.72, 2],
];
function digit(c, value, x, y, size) {
  const chars = String(value),
    scale = size * 0.48;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.lineWidth = 0.14;
  c.lineCap = "round";
  for (const ch of chars) {
    const bits = ch === "-" ? 8 : segmentMasks[Number(ch)];
    segments.forEach(([x1, y1, x2, y2], i) => {
      c.strokeStyle = bits & (1 << i) ? "#e6ad69" : "#373b33";
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    });
    c.translate(1.1, 0);
  }
  c.restore();
}

// The entrance board carries the floor plan. One hinged stock/inspection card per
// room can be read at the selected machine. Its frame and page are world geometry.
export function inspectionCard(room) {
  const frame = new T.Group();
  room.add(frame);
  const b = new Batch(frame);
  b.box(0, 0, -0.028, 1.06, 0.73, 0.052, "#536467", "metal");
  for (const x of [-0.34, 0.34])
    b.cyl(
      x,
      -0.355,
      -0.004,
      0.037,
      0.15,
      0.037,
      "#b2bcb9",
      "metal",
      0,
      0,
      Math.PI / 2,
    );
  b.flush();
  let current = null;
  const page = sign(frame, 0, 0, 0.002, 1.035, 0.697, () => {}, { width: 800 });
  frame.visible = false;
  page.userData.dismiss = () => {
    frame.visible = false;
    current = null;
  };
  page.userData.prompt = "Turn the page";
  page.userData.use = () => {
    page.userData.dismiss();
    return { overview: true };
  };
  function refresh() {
    if (!current || !frame.visible) return;
    const { item, options } = current,
      { f, spec, state, id } = item;
    page.userData.redraw((c, w, h) => {
      c.fillStyle = "#eae9d8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#345653";
      c.fillRect(0, 0, w, h * 0.15);
      text(
        c,
        stationCode(f.code, id) +
          "     " +
          (spec.type === "observe" ? "Asset record" : "Station record"),
        w * 0.045,
        h * 0.104,
        w * 0.031,
      );
      const after = wrap(
        c,
        options.title ?? spec.title,
        w * 0.045,
        h * 0.267,
        w * 0.91,
        w * 0.039,
        h * 0.072,
        ink,
        2,
      );
      const next = wrap(
        c,
        options.detail ?? f.explain,
        w * 0.045,
        after + h * 0.012,
        w * 0.91,
        w * 0.026,
        h * 0.061,
        ink,
        3,
      );
      wrap(
        c,
        f.input + "   →   " + f.output,
        w * 0.045,
        next + h * 0.05,
        w * 0.91,
        w * 0.026,
        h * 0.062,
        "#385e58",
        2,
      );
      const status =
        spec.type === "observe" && !spec.fit
          ? "Inspection point"
          : state.feedback;
      text(c, status, w * 0.045, h * 0.879, w * 0.027, ink);
      text(c, "Close record   ↩", w * 0.045, h * 0.963, w * 0.024, "#58695f");
    });
  }
  return {
    page,
    refresh,
    dismiss(item, title) {
      if (current?.item !== item || current.options.title !== title)
        return false;
      page.userData.dismiss();
      return true;
    },
    show(item, group, x, y, z, options = {}) {
      if (
        current?.item === item &&
        current.options.title === options.title &&
        frame.visible
      )
        return page.userData.use();
      current = { item, options };
      const side = options.side ?? 1;
      frame.rotation.y = side === -1 ? Math.PI : 0;
      frame.position.set(
        group.position.x + x,
        group.position.y + y,
        group.position.z + z + side * 0.043,
      );
      frame.visible = true;
      refresh();
      return { framing: page };
    },
  };
}

// Draw the actual CP-18 key arrangement. Each membrane switch has its own hit region.
// What using a control does, in a word or two; the machine's name follows.
const CONTROL_PROMPT = {
  info: "Read the plate",
  start: "Start",
  stop: "Stop",
  estop: "Emergency stop",
  guard: "Open the guard",
  cassette: "Check the bearing",
  readout: "Read the display",
  brake: "Use the brake",
  roll: "Turn the handwheel",
  sample: "Take a sample",
  pedal: "Press the pedal",
  cp18: "Use the panel",
  presets: "Choose a program",
  screen: "Use the screen",
  dial: "Turn the dial",
  channel: "Change the channel",
};
const stitchKeys = [
  ["reverse", "↤", 0.105, 0.31],
  ["overlap", "≋", 0.105, 0.72],
  ["confirm", "↵", 0.29, 0.72],
  ["segment", "ABCD", 0.435, 0.72],
  ["minus", "−", 0.565, 0.72],
  ["plus", "+", 0.69, 0.72],
  ["count", "i", 0.87, 0.59],
];
function stitchPanel(state, c, w, h) {
  c.fillStyle = "#e0e4dd";
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < 2; j++) {
    const x = 0.25 + j * 0.238;
    text(c, j ? "C      D" : "A      B", w * x, h * 0.178, w * 0.028, ink);
    c.fillStyle = "#262c2b";
    c.fillRect(w * x, h * 0.211, w * 0.213, h * 0.272);
    const counter = String(state.count).padStart(4, "0").slice(-4);
    for (let i = 0; i < 2; i++) {
      const segment = j * 2 + i;
      const blank =
        state.editing &&
        !state.countView &&
        state.segment === segment &&
        Math.floor(performance.now() / 650) % 2;
      const disabled =
        state.pattern === "reverse" &&
        (j === 0 ? state.startMode : state.endMode) === 0;
      const value = state.countView
        ? counter[segment]
        : disabled
          ? "-"
          : state.stitches[segment];
      if (state.power && !blank)
        digit(c, value, w * (x + 0.02 + i * 0.103), h * 0.253, h * 0.182);
    }
    if (
      state.power &&
      !state.countView &&
      Math.floor(state.segment / 2) === j
    ) {
      c.fillStyle = "#f5b361";
      c.fillRect(
        w * (x + 0.024 + 0.108 * (state.segment % 2)),
        h * 0.45,
        w * 0.035,
        h * 0.011,
      );
    }
  }
  text(c, "CP-18", w * 0.795, h * 0.214, w * 0.045, ink, 700);
  for (const [key, label, x, y] of stitchKeys) {
    round(c, w * x, h * y, h * 0.134, "#909b91");
    round(c, w * x, h * y, h * 0.119, key === "count" ? "#b9c9b8" : "#e9eae2");
    c.textAlign = "center";
    text(
      c,
      label,
      w * x,
      h * (y + 0.053),
      h * (key === "segment" ? 0.089 : 0.14),
      ink,
    );
    c.textAlign = "left";
  }
  for (const [x, y, on] of [
    [0.031, 0.19, state.pattern === "reverse"],
    [0.031, 0.6, state.pattern === "overlap"],
    [0.96, 0.36, state.countView],
  ])
    round(
      c,
      w * x,
      h * y,
      h * 0.027,
      on && state.power ? "#41b985" : "#788478",
    );
}
function switchStitch(state, key) {
  if (!state.power || state.running) return false;
  if (key === "count") state.countView = !state.countView;
  else if (key === "reverse" || key === "overlap") {
    state.pattern = state.pattern === key ? "plain" : key;
    state.editing = false;
    if (state.pattern === "overlap")
      state.stitches = [
        ...state.stitches.slice(0, 3),
        Math.min(9, state.stitches[3]),
      ];
    state.countView = false;
  } else if (key === "confirm") {
    if (!state.editing && state.pattern === "reverse")
      state.startMode = ((state.startMode ?? 1) + 1) % 3;
    state.editing = false;
    state.countView = false;
  } else if (key === "segment") {
    state.editing = true;
    state.countView = false;
    state.segment = (state.segment + 1) % 4;
  } else if (key === "minus" && !state.editing && state.pattern === "reverse") {
    state.endMode = ((state.endMode ?? 1) + 1) % 3;
  } else {
    state.editing = true;
    state.countView = false;
    const steps = [...state.stitches];
    steps[state.segment] = T.MathUtils.clamp(
      steps[state.segment] + (key === "plus" ? 1 : -1),
      0,
      state.pattern === "overlap" && state.segment === 3 ? 9 : 15,
    );
    state.stitches = steps;
  }
  state.feedback = state.countView
    ? "Piece counter"
    : state.pattern +
      " stitch / " +
      String.fromCharCode(65 + state.segment) +
      " " +
      state.stitches[state.segment];
  return true;
}

export function stationHardware(item, group, bounds, card, targets, onSound) {
  const { f, spec, state, id, source } = item,
    actions = {},
    redraws = [],
    fittings = new Batch(group);
  const { width, depth, height } = bounds;
  const [bx, bz] = bounds.panel || [
    Math.min(width * 0.34, 1.45),
    (bounds.z || 0) + depth / 2 + 0.035,
  ];
  const by = bounds.panelY || Math.min(1.36, height * 0.73);
  const faceZ = bz + 0.085;
  const contact = (name, mesh, fn) => {
    actions[name] = mesh;
    mesh.name = f.code + "/" + id + "/" + name;
    mesh.userData.prompt =
      stationCode(f.code, id) +
      " · " +
      (CONTROL_PROMPT[name] ?? "Use") +
      (spec.title ? " · " + spec.title : "");
    mesh.userData.use = (hit) => {
      if (isSewingHead(spec.key) && !hit?.operator) {
        state.operatorDelay = 8;
        if (state.operatorCycle && state.running) {
          state.running = false;
          state.seamTime = 0;
          state.feedback = "Operator paused · pedal ready";
        }
        state.operatorCycle = false;
      }
      const result = fn(hit);
      for (const draw of redraws) draw();
      card.refresh();
      onSound(
        result === false ? "deny" : "click",
        group.position.x + bx,
        by,
        group.position.z + bz,
      );
      return result;
    };
    targets.push(mesh);
    return mesh;
  };
  const addButton = (name, x, y, z, color, fn, diam = 0.064) => {
    fittings.cyl(
      x,
      y,
      z - 0.018,
      diam * 1.28,
      0.032,
      diam * 1.28,
      "#4a514e",
      "metal",
      Math.PI / 2,
    );
    const mesh = solid(group, "cyl", x, y, z, diam, 0.035, diam, color);
    mesh.rotation.x = Math.PI / 2;
    return contact(name, mesh, fn);
  };
  const [px, py, pz] = bounds.plate || [
    bx,
    Math.min(height - 0.04, by + 0.29),
    bz + 0.024,
  ];
  const info = sign(
    group,
    px,
    Math.max(0.45, py),
    pz + 0.027,
    0.62,
    0.154,
    (c, w, h) => {
      c.fillStyle = "#d7dacf";
      c.fillRect(0, 0, w, h);
      round(c, w * 0.08, h * 0.5, h * 0.29, "#325655");
      text(c, "i", w * 0.074, h * 0.64, h * 0.43);
      text(c, stationCode(f.code, id), w * 0.158, h * 0.35, h * 0.22, ink, 700);
      c.font = "600 20px sans-serif";
      const size = Math.min(
        h * 0.284,
        ((w * 0.81) / Math.max(1, c.measureText(spec.title).width)) * 20,
      );
      text(c, spec.title, w * 0.158, h * 0.77, size, ink);
    },
    { width: 440 },
  );
  contact("info", info, () =>
    card.show(item, group, px, Math.max(0.45, py) + 0.453, pz),
  );
  const button = (key, offset, color, fn) =>
    addButton(key, bx + offset, by, faceZ, color, fn);
  const drawSign = (x, y, z, w, h, draw) => {
    const mesh = sign(group, x, y, z, w, h, draw, { width: 500 });
    redraws.push(() => mesh.userData.redraw());
    return mesh;
  };
  let motion = () => {};
  const meter = meterSpec(item);
  if (meter) {
    const readout = drawSign(...meter.face, (c, w, h) => {
      c.fillStyle = "#20312d";
      c.fillRect(0, 0, w, h);
      const [label, unit, base, amplitude, places] =
        meter.channels[state.channel || 0];
      const ready = meter.continuous || state.sampleProgress >= 1;
      const v =
        base === undefined
          ? unit
          : (
              base +
              Math.sin(
                meter.continuous ? performance.now() / 4400 : state.count * 1.3,
              ) *
                amplitude
            ).toFixed(places) +
            " " +
            unit;
      text(c, label, w * 0.025, h * 0.31, h * 0.24, "#c1ceb3");
      text(
        c,
        ready ? v : state.sample ? "Acquiring…" : "Await specimen",
        w * 0.025,
        h * 0.831,
        h * 0.39,
        "#ddedc6",
      );
    });
    contact("readout", readout, () => ({ framing: readout }));
  }
  if (meter?.continuous && meter.channels.length > 1) {
    const [mx, my, mz, mw] = meter.face;
    const advance = () => {
      state.channel = ((state.channel || 0) + 1) % meter.channels.length;
      state.feedback = meter.channels[state.channel][0];
    };
    addButton(
      "channel",
      mx + mw / 2 + 0.036,
      my,
      mz + 0.002,
      "#4b6460",
      advance,
      0.048,
    );
  } else if (spec.type === "observe") {
    // Passive services have a nameplate, pipe tags and their built-in indicators.
  } else if (spec.type === "handling") {
    const lever = solid(
      group,
      "box",
      width * 0.39,
      0.23,
      depth / 2 + 0.065,
      0.16,
      0.04,
      0.125,
      "#b6ab66",
    );
    contact("brake", lever, () => {
      state.braked = !state.braked;
      lever.rotation.x = state.braked ? -0.35 : 0.35;
      state.feedback = state.braked
        ? "Caster brake set"
        : "Caster brake released";
    });
    const handle = solid(
      group,
      "box",
      0,
      1.11,
      depth / 2 + 0.08,
      0.84,
      0.055,
      0.068,
      "#8c9d9e",
    );
    contact("roll", handle, () => {
      if (state.braked) {
        state.feedback = "Caster brake set";
        return false;
      }
      state.parked = !state.parked;
      state.feedback = state.parked ? "At sorting bay" : "At dispatch mark";
    });
    motion = (dt) => {
      group.position.x = T.MathUtils.damp(
        group.position.x,
        item.x + (state.parked ? 0.47 : 0),
        9,
        dt,
      );
    };
  } else if (spec.type === "sample") {
    const vial = f.template === 58,
      staple = f.template === 56 && Number(id) < 3;
    const swatch = solid(
      group,
      vial ? "cyl" : staple ? "sphere" : "box",
      bx,
      Math.max(0.95, by),
      bz + 0.047,
      vial ? 0.045 : 0.2,
      vial ? 0.11 : staple ? 0.075 : 0.034,
      vial ? 0.045 : 0.14,
      vial ? "#a3b3b1" : staple ? "#d4cab3" : "#7f9393",
    );
    contact("sample", swatch, () => {
      state.sample = !state.sample;
      state.sampleProgress = 0;
      state.phase = 0;
      state.feedback = state.sample
        ? "Specimen in position"
        : "Specimen released";
      swatch.position.z = bz + 0.047 + (state.sample ? -0.034 : 0);
    });
    motion = (dt) => {
      if (!state.sample || state.sampleProgress >= 1) return;
      state.sampleProgress = Math.min(
        1,
        (state.sampleProgress || 0) + dt * 0.33,
      );
      state.phase = state.sampleProgress;
      if (state.sampleProgress === 1) {
        state.count++;
        state.feedback = "Sample record complete";
      }
    };
    fittings.box(
      bx,
      Math.max(0.95, by) - 0.027,
      bz,
      0.22,
      0.028,
      0.18,
      "#9aa9a8",
      "metal",
    );
  } else if (isSewingHead(spec.key)) {
    // Power is at the table edge. The foot pedal drives the needle. A CP-18
    // belongs only on the reference lockstitch configurations.
    const setPower = (on) => {
      state.power = on;
      if (!on) {
        state.running = false;
        state.seamTime = 0;
      }
      state.feedback = on ? "Power on · pedal ready" : "Power off";
    };
    fittings.box(bx, by, bz, 0.19, 0.112, 0.1, ivory);
    button("powerOff", -0.047, "#a43a31", () => setPower(false));
    button("powerOn", 0.047, "#313a37", () => setPower(true));
    const treadle = solid(
      group,
      "box",
      -0.02,
      0.109,
      0.13,
      0.245,
      0.037,
      0.28,
      "#535751",
    );
    contact("pedal", treadle, () => {
      if (
        state.trip ||
        state.isolated ||
        state.locked ||
        state.open ||
        state.removed
      ) {
        state.feedback = "Drive interlock active";
        return false;
      }
      if (!state.power) {
        state.feedback = "Motor power off";
        return false;
      }
      if (state.editing) {
        state.feedback = "Confirm pattern setting";
        return false;
      }
      if (state.running) return false;
      state.running = true;
      const [a, b, c, d] = state.stitches;
      const passes = (mode, forward, back) =>
        mode === 0 ? 0 : back + (mode === 2 ? forward : 0);
      const stitchCount =
        state.pattern === "overlap"
          ? d > 0
            ? a + Math.floor(d / 2) * b + Math.floor((d - 1) / 2) * c
            : 0
          : passes(state.startMode ?? 1, a, b) +
            passes(state.endMode ?? 1, c, d);
      state.seamTime =
        0.9 +
        (state.pattern === "plain"
          ? 0
          : stitchCount * (state.pattern === "overlap" ? 0.06 : 0.025));
      state.feedback = "Stitching sample";
    });
    motion = (dt) => {
      if (state.running && (state.seamTime -= dt) <= 0) {
        state.running = false;
        state.seamTime = 0;
        state.count++;
        state.feedback = "Seam complete";
      }
      treadle.rotation.x = state.running ? -0.28 : -0.1;
    };
    if (
      (f.template === 34 && source === 0) ||
      (f.template === 29 && spec.key === "sewing")
    ) {
      const x = 0.018,
        y = 1.404,
        z = -0.035;
      fittings.box(
        x,
        y - 0.082,
        z - 0.026,
        0.062,
        0.156,
        0.032,
        "#727c73",
        "metal",
      );
      fittings.box(x, y, z, 0.248, 0.101, 0.038, ivory);
      const panel = drawSign(x, y, z + 0.02, 0.24, 0.093, (c, w, h) =>
        stitchPanel(state, c, w, h),
      );
      panel.userData.keyAt = (hit) => {
        const u = hit.uv.x,
          v = 1 - hit.uv.y;
        const key = stitchKeys.find(
          ([, , kx, ky]) =>
            Math.hypot((u - kx) * 0.24, (v - ky) * 0.093) < 0.014,
        );
        return key?.[0];
      };
      contact("cp18", panel, (hit) => {
        const key = panel.userData.keyAt(hit);
        return key === undefined
          ? { framing: panel }
          : switchStitch(state, key);
      });
    }
  } else if (f.template === 43 && id === "02") {
    const x = 0,
      y = height * 0.87,
      z = depth / 2 + 0.06,
      dial = x + 0.218,
      dialY = y - 0.025;
    const programs = [
      "Normal colour",
      "Normal white",
      "Mild",
      "Delicate 30",
      "Microfibre",
      "Rinse",
    ];
    const presetX = (i) => 0.262 + (i % 3) * 0.074,
      presetY = (i) => 0.486 + Math.floor(i / 3) * 0.24;
    fittings.box(x, y, z - 0.035, 0.73, 0.228, 0.072, "#415a70", "metal");
    const panel = drawSign(x, y, z + 0.006, 0.71, 0.217, (c, w, h) => {
      c.fillStyle = "#526b7e";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const X = presetX(i),
          Y = presetY(i),
          row = 0.058 + i * 0.147;
        text(
          c,
          String(i + 1),
          0.016 * w,
          (row + 0.088) * h,
          0.084 * h,
          "#e5e7db",
        );
        c.fillStyle = "#d2d6cc";
        c.fillRect(0.048 * w, row * h, 0.133 * w, 0.114 * h);
        text(c, programs[i], 0.052 * w, (row + 0.083) * h, 0.061 * h, ink);
        c.fillStyle = "#233234";
        c.beginPath();
        c.roundRect(
          (X - 0.028) * w,
          (Y - 0.096) * h,
          0.056 * w,
          0.192 * h,
          h * 0.024,
        );
        c.fill();
        c.fillStyle = state.program === i ? "#d5dfcd" : "#a7b7bb";
        c.beginPath();
        c.roundRect(
          (X - 0.023) * w,
          (Y - 0.082) * h,
          0.046 * w,
          0.164 * h,
          h * 0.02,
        );
        c.fill();
        text(
          c,
          String(i + 1),
          w * X - h * 0.037,
          h * (Y + 0.042),
          h * 0.124,
          ink,
        );
      }
      c.fillStyle = "#202d32";
      c.fillRect(w * 0.451, h * 0.382, w * 0.218, h * 0.447);
      c.fillStyle = "#3a4540";
      c.fillRect(w * 0.458, h * 0.401, w * 0.204, h * 0.408);
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI) / 10;
        round(
          c,
          w * 0.807 + Math.cos(a) * w * 0.102,
          h * 0.616 + Math.sin(a) * w * 0.102,
          w * 0.0055,
          "#29343a",
        );
      }
      const cycleLocked = state.feedback === "Cycle in progress";
      const status = cycleLocked
        ? "CYCLE ACTIVE"
        : state.paused
          ? "PAUSED"
          : state.pauseMenu
            ? "> PAUSE"
            : state.running
              ? "RUNNING"
              : "SELECT";
      text(
        c,
        status,
        w * 0.467,
        h * 0.56,
        h * (cycleLocked ? 0.067 : 0.091),
        "#cfdcae",
      );
      text(
        c,
        programs[state.program],
        w * 0.467,
        h * 0.739,
        h * 0.08,
        "#dce5bb",
      );
    });
    const select = (program) => {
      if (state.running || state.paused) {
        state.feedback = "Cycle in progress";
        return false;
      }
      state.program = program;
      state.feedback = "Wash program " + (program + 1);
    };
    panel.userData.keyAt = (hit) => {
      const u = hit.uv.x,
        v = 1 - hit.uv.y;
      for (let i = 0; i < 6; i++)
        if (
          Math.abs(u - presetX(i)) < 0.028 &&
          Math.abs(v - presetY(i)) < 0.096
        )
          return i;
    };
    contact("presets", panel, (hit) => {
      const program = panel.userData.keyAt(hit);
      return program === undefined ? { framing: panel } : select(program);
    });
    const dialAction = (hit) => {
      const pt = group.worldToLocal(hit.point.clone());
      if (Math.hypot(pt.x - dial, pt.y - dialY) <= 0.04) return 0;
      return pt.x < dial ? -1 : 1;
    };
    const wheel = addButton(
      "dial",
      dial,
      dialY,
      z + 0.023,
      "#516064",
      (hit) => {
        const step = dialAction(hit);
        if (step)
          return select(
            (state.program + step + programs.length) % programs.length,
          );
        if (state.paused) {
          state.running = true;
          state.paused = false;
          state.feedback = "Wash cycle running";
          return;
        }
        if (state.running) {
          if (state.pauseMenu) {
            state.running = false;
            state.paused = true;
            state.pauseMenu = false;
            state.feedback = "Wash paused";
          } else {
            state.pauseMenu = true;
            state.feedback = "Pause selected";
          }
          return;
        }
        state.running = true;
        state.seamTime = 8 + state.program;
        state.feedback = "Wash cycle running";
      },
      0.141,
    );
    wheel.userData.keyAt = dialAction;
    motion = (dt) => {
      wheel.rotation.y = (state.program * Math.PI) / 3;
      if (state.running && (state.seamTime -= dt) <= 0) {
        state.running = false;
        state.pauseMenu = false;
        state.seamTime = 0;
        state.count++;
        state.feedback = "Cycle complete";
      }
    };
  } else {
    fittings.box(bx, by, bz, 0.38, 0.17, 0.1, ivory, "metal");
    const run = button("start", -0.12, green, () => operate(state, "start"));
    button("stop", 0, "#343837", () => operate(state, "stop"));
    const estop = button("estop", 0.12, "#ad312b", () => {
      return operate(state, state.trip ? "reset" : "estop");
    });
    fittings.cyl(
      bx + 0.12,
      by,
      faceZ - 0.029,
      0.088,
      0.026,
      0.088,
      "#dec54c",
      "enamel",
      Math.PI / 2,
    );
    const service =
      (f.template === 1 && id === "01") ||
      ["card", "rotor", "winder", "shredder", "spindles", "stenter"].includes(
        spec.key,
      );
    if (service) {
      const x = bx,
        y = by - 0.31,
        z = faceZ + 0.006;
      fittings.box(x, y, bz, 0.54, 0.3, 0.11, "#a5afa7", "metal");
      const commands = [
        ["isolate", "ISO"],
        ["lock", "LOCK"],
        ["release", "REL"],
        ["verify", "TEST"],
      ];
      sign(
        group,
        x,
        y - 0.087,
        z,
        0.49,
        0.055,
        (c, w, h) => {
          c.fillStyle = "#adb6af";
          c.fillRect(0, 0, w, h);
          commands.forEach((v, i) =>
            text(c, v[1], w * (0.024 + i * 0.25), h * 0.72, h * 0.53, ink),
          );
        },
        { width: 280 },
      );
      const parts = commands.map(([k], i) =>
        addButton(
          k,
          x - 0.182 + i * 0.12,
          y + 0.023,
          z,
          i === 1 ? "#8f7660" : "#625e50",
          () => operate(state, k),
          0.072,
        ),
      );
      const hatch = solid(
        group,
        "box",
        x - 0.56,
        by - 0.17,
        z,
        0.4,
        0.46,
        0.034,
        "#84978d",
      );
      const bearing = solid(
        group,
        "cyl",
        x - 0.56,
        by - 0.18,
        z - 0.057,
        0.18,
        0.058,
        0.18,
        "#939e9b",
      );
      bearing.rotation.x = Math.PI / 2;
      contact("guard", hatch, () => operate(state, "guard"));
      contact("cassette", bearing, () => operate(state, "cassette"));
      const lockBody = solid(
        group,
        "box",
        parts[1].position.x,
        y - 0.015,
        z + 0.059,
        0.04,
        0.07,
        0.031,
        "#bb4c3e",
      );
      lockBody.raycast = () => {};
      motion = () => {
        parts[0].rotation.y = state.isolated ? Math.PI / 2 : 0;
        lockBody.visible = state.locked;
        hatch.position.y = by - 0.17 + (state.open ? 0.49 : 0);
        bearing.position.z = z + (state.removed ? 0.13 : -0.057);
        bearing.visible = state.open;
      };
    }
    // A small control terminal is fitted only to the machine families with a console.
    if (["plucker", "cnc", "laser", "circular", "stenter"].includes(spec.key)) {
      const y = by + 0.2,
        z = faceZ - 0.015;
      const serviceScreen = f.template === 1 && id === "01";
      fittings.box(bx, y, z - 0.036, 0.396, 0.234, 0.065, "#394849", "metal");
      let page = 0;
      const screen = drawSign(bx, y, z, 0.359, 0.195, (c, w, h) => {
        c.fillStyle = "#182b2f";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#446266";
        c.fillRect(0, 0, w, h * 0.21);
        text(c, f.code + "   " + id, w * 0.035, h * 0.155, h * 0.121);
        if (serviceScreen)
          text(c, "Cycle   " + state.count, w * 0.61, h * 0.155, h * 0.121);
        if (!page) {
          text(
            c,
            state.running ? "Run" : state.trip ? "Emergency stop" : "Stopped",
            w * 0.035,
            h * 0.46,
            h * 0.17,
            state.running ? "#a3d7ab" : "#efc085",
          );
          c.fillStyle = "#405456";
          c.fillRect(w * 0.04, h * 0.58, w * 0.88, h * 0.1);
          c.fillStyle = "#88b9b0";
          c.fillRect(w * 0.04, h * 0.58, w * 0.88 * state.phase, h * 0.1);
          text(
            c,
            serviceScreen ? state.feedback : "Cycle   " + state.count,
            w * 0.035,
            h * 0.857,
            h * 0.13,
            "#d5e0d8",
          );
        } else
          wrap(
            c,
            instrument(f, state),
            w * 0.035,
            h * 0.43,
            w * 0.93,
            h * 0.142,
            h * 0.2,
            "#d5e0d8",
            3,
          );
      });
      contact("screen", screen, () => {
        page = 1 - page;
        return { framing: screen };
      });
    }
    const moving = motion;
    motion = (dt) => {
      moving(dt);
      run.material.color.set(state.running ? "#269765" : "#387352");
      estop.position.z = faceZ - (state.trip ? 0.018 : 0);
    };
  }
  fittings.flush();
  motion(0);
  return { actions, motion, refresh: () => redraws.forEach((fn) => fn()) };
}
