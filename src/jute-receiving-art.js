import { aabb } from "../core/boxes.js";
import {
  gradingDesk,
  gradingStock,
  meterButtons,
} from "../shared/jute-grading.js";
import { sign, label, text } from "./render-kit.js";
import { form } from "./stock.js";
export const paper = "#f4ecd5";
const ink = "#273931";

export function dial(c, w, h, state) {
  c.fillStyle = "#d8d4bf";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#ebe6d2";
  c.fillRect(w * 0.075, h * 0.07, w * 0.85, h * 0.44);
  const cx = w * 0.5,
    cy = h * 0.47,
    r = w * 0.37;
  c.beginPath();
  c.strokeStyle = "#a44032";
  c.lineWidth = w * 0.021;
  c.arc(cx, cy, r * 1.025, Math.PI * 1.73, Math.PI * 1.86);
  c.stroke();
  for (let n = 6; n <= 30; n += 2) {
    const angle = Math.PI * (1.14 + ((n - 6) / 24) * 0.72);
    c.strokeStyle = ink;
    c.lineWidth = w * 0.007;
    c.beginPath();
    c.moveTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    c.lineTo(cx + Math.cos(angle) * r * 0.88, cy + Math.sin(angle) * r * 0.88);
    c.stroke();
    if (n % 4 === 2) {
      c.textAlign = "center";
      text(
        c,
        String(n),
        cx + Math.cos(angle) * r * 0.77,
        cy + Math.sin(angle) * r * 0.77,
        w * 0.056,
        ink,
      );
    }
  }
  const angle =
    Math.PI *
    (1.14 +
      (((state.batteryTest ? 28 : (state.readings[state.point] ?? 6)) - 6) /
        24) *
        0.72);
  c.strokeStyle = "#a72e25";
  c.lineWidth = w * 0.014;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
  c.stroke();
  c.textAlign = "center";
  text(c, "JFM I", cx, h * 0.6, w * 0.105, ink);
  for (const { u, label } of Object.values(meterButtons))
    text(c, label, u * w, h * 0.91, w * 0.082, ink);
}

export function furnishJuteReceiving(group, batch, boxes, targets) {
  // The seated supervisor faces their register; keep the approach clear.
  for (const dx of [-0.56, 0.56])
    for (const dz of [-0.23, 0.23])
      batch.box(
        gradingDesk.x + dx,
        0.4,
        gradingDesk.z + dz,
        0.07,
        0.78,
        0.07,
        "#536560",
        "metal",
      );
  const {
    x: deskX,
    z: deskZ,
    width: deskWidth,
    depth: deskDepth,
  } = gradingDesk;
  batch.box(
    deskX,
    0.8,
    deskZ,
    deskWidth,
    0.05,
    deskDepth,
    "#aa916b",
    "textile",
  );
  batch.box(deskX, 0.46, deskZ + 0.5, 0.49, 0.075, 0.47, "#7c664e", "textile");
  batch.box(deskX, 0.23, deskZ + 0.52, 0.12, 0.45, 0.13, "#56635d", "metal");
  batch.box(deskX, 0.72, deskZ + 0.74, 0.45, 0.43, 0.06, "#7c664e", "textile");
  boxes.push(aabb(deskX, 0.41, deskZ, deskWidth, 0.82, deskDepth));
  for (const { x, z, width, depth, name, description } of gradingStock) {
    batch.box(x, 0.12, z, width, 0.2, depth, "#877256", "textile");
    for (const dx of [-1.3, 0, 1.3]) form(batch, "bale", x + dx, 0.22, z, 1);
    boxes.push(aabb(x, 0.7, z, width, 1.4, depth));
    sign(group, x, 1.92, z, 3.5, 0.65, label(name, description));
  }
  const plan = sign(
    group,
    0,
    2.5,
    -12.77,
    7.4,
    1.0,
    label(
      "Raw jute receiving",
      "Weighbridge  →  grade comparison  →  three moisture readings  →  stack grading  →  godown",
    ),
  );
  plan.userData.prompt = "Read the receiving sequence";
  plan.userData.use = () => ({ framing: plan });
  targets.push(plan);
  const entrancePlan = sign(
    group,
    -2.4,
    2.66,
    12.78,
    1.36,
    0.61,
    label("Raw jute receiving", "Tables A and B ahead"),
    { ry: Math.PI },
  );
  entrancePlan.userData.prompt = "Read the jute receiving sign";
  entrancePlan.userData.use = () => ({ framing: entrancePlan });
  targets.push(entrancePlan);
}

export function gradingSheet(source, state) {
  return (c, w, h) => {
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    const left = w * 0.05;
    text(
      c,
      "Purchase grade note  /  Practice bale " + (source + 1),
      left,
      h * 0.14,
      w * 0.042,
      ink,
    );
    text(c, "Moisture regain (%)", left, h * 0.33, w * 0.066, ink);
    for (let i = 0; i < 3; i++)
      text(
        c,
        ["A", "B", "C"][i] + "   " + (state.readings[i] ?? "—"),
        left + w * 0.3 * i,
        h * 0.52,
        w * 0.066,
        ink,
      );
    text(c, state.feedback, left, h * 0.7, w * 0.039, ink);
    c.fillStyle = "#36544a";
    c.fillRect(0, h * 0.76, w, h * 0.24);
    text(
      c,
      state.filed
        ? "Moisture entry filed · stack grading desk"
        : "File moisture entry",
      left,
      h * 0.925,
      w * 0.047,
      "#fcf6df",
    );
  };
}
