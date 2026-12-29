import { FACADE_WALL_DEPTH } from "./campus-building.js";
import { sign, solid, text } from "./render-kit.js";

const backingDepth = 0.016;
const faceClearance = 0.002;
const frameTint = "#575a51";
const green = "#245441";
const cream = "#f5f0dc";
const accent = "#cddcb1";

export const DOOR_POST_NOTICES = {
  y: 2.3,
  height: 0.64,
  panels: [
    { x: -5.55, width: 0.74, draw: safetyNotice, subject: "safety" },
    { x: -4.53, width: 0.92, draw: visitorNotice, subject: "visitor" },
  ],
};

export function doorPostNoticeFaceZ(d) {
  return d.form.hall.z1 + FACADE_WALL_DEPTH / 2 + backingDepth + faceClearance;
}

function mountedPrint(c, w, h, paper) {
  const lip = h * 0.017;
  c.fillStyle = frameTint;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#a3a296";
  c.fillRect(0, 0, w, lip * 0.32);
  c.fillRect(0, 0, lip * 0.32, h);
  c.fillStyle = "#3e443d";
  c.fillRect(0, h - lip * 0.32, w, lip * 0.32);
  c.fillRect(w - lip * 0.32, 0, lip * 0.32, h);
  c.fillStyle = paper;
  c.fillRect(lip, lip, w - 2 * lip, h - 2 * lip);
}

function safetyNotice(c, w, h) {
  mountedPrint(c, w, h, green);
  const left = w * 0.078;
  text(c, "Safety notice", left, h * 0.24, h * 0.105, cream, 700);

  // The triangle and checklist are printed marks, with no separate controls.
  const x = w * 0.86,
    y = h * 0.195,
    size = h * 0.065;
  c.strokeStyle = accent;
  c.lineWidth = h * 0.006;
  c.beginPath();
  c.moveTo(x, y - size);
  c.lineTo(x + size, y + size * 0.7);
  c.lineTo(x - size, y + size * 0.7);
  c.lineTo(x, y - size);
  c.stroke();
  c.fillStyle = accent;
  c.fillRect(x - size * 0.05, y - size * 0.34, size * 0.1, size * 0.55);
  c.fillRect(x - size * 0.05, y + size * 0.36, size * 0.1, size * 0.12);
  for (const [i, instruction] of [
    "Talk to the guard",
    "Keep the exit clear",
    "Follow marked routes",
  ].entries()) {
    const row = h * (0.355 + i * 0.18);
    c.fillStyle = "#709980";
    c.fillRect(left, row, w - 2 * left, h * 0.0025);
    c.fillStyle = accent;
    c.fillRect(left, row + h * 0.069, h * 0.019, h * 0.019);
    text(c, instruction, left + w * 0.062, row + h * 0.104, h * 0.073, cream);
  }
}

function visitorNotice(c, w, h) {
  mountedPrint(c, w, h, cream);
  const left = w * 0.068,
    width = w - 2 * left,
    ink = "#2f3e34";
  text(c, "Visitor entry", left, h * 0.235, h * 0.118, green, 700);

  const x = w * 0.805,
    y = h * 0.125,
    cardWidth = w * 0.123,
    cardHeight = h * 0.12,
    edge = h * 0.008;
  c.fillStyle = "#628270";
  c.fillRect(x, y, cardWidth, cardHeight);
  c.fillStyle = cream;
  c.fillRect(x + edge, y + edge, cardWidth - 2 * edge, cardHeight - 2 * edge);
  c.fillStyle = "#628270";
  c.fillRect(x + edge, y + cardHeight * 0.28, cardWidth - 2 * edge, edge * 2);
  c.fillRect(x + edge * 3, y + cardHeight * 0.66, cardWidth * 0.28, edge);

  for (const [i, [heading, detail]] of [
    ["Account card", "Present it at the door reader."],
    ["Reception", "Ask staff about the practice visit."],
  ].entries()) {
    const row = h * (0.31 + i * 0.245);
    c.fillStyle = "#bdb9a5";
    c.fillRect(left, row, width, h * 0.003);
    text(c, heading, left, row + h * 0.093, h * 0.073, green, 700);
    text(c, detail, left, row + h * 0.182, h * 0.065, ink, 500);
  }
  c.fillStyle = "#dde3ca";
  c.fillRect(left, h * 0.8, width, h * 0.12);
  text(
    c,
    "Practice badges are for training only.",
    left + w * 0.026,
    h * 0.884,
    h * 0.065,
    green,
    700,
  );
}

export function doorPostNotices(group, targets, d, floorCode, plate) {
  const { y, height, panels } = DOOR_POST_NOTICES;
  const z = doorPostNoticeFaceZ(d);
  const backing = (x, cy, width, h) =>
    solid(
      group,
      "box",
      x,
      cy,
      z - faceClearance - backingDepth / 2,
      width,
      h,
      backingDepth,
      frameTint,
    );
  backing(
    plate.position.x,
    plate.position.y,
    plate.geometry.parameters.width,
    plate.geometry.parameters.height,
  );
  for (const { x, width, draw, subject } of panels) {
    backing(x, y, width, height);
    const face = sign(group, x, y, z, width, height, draw);
    face.name = `D01 ${subject} notice`;
    face.userData.prompt = `Read the ${subject} notice`;
    face.userData.objectCode = `${floorCode}-${subject}-notice`;
    face.userData.margin = 1.26;
    face.userData.use = () => ({ framing: face });
    targets.push(face);
  }
}
