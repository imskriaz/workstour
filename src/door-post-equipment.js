import { ExtrudeGeometry, Path, Shape } from "three";

const rubber = "#222525";
const plastic = "#303537";
const anodized = "#33393f";

// The spring clip and cord hole both pass through the physical silhouette.
function whistleGeometry() {
  const shell = new Shape();
  shell.moveTo(-0.47, 0.61);
  shell.quadraticCurveTo(-0.49, 0.65, -0.48, 0.93);
  shell.quadraticCurveTo(-0.48, 1, -0.44, 1);
  shell.lineTo(0.11, 1);
  shell.quadraticCurveTo(0.26, 1, 0.4, 0.6);
  shell.lineTo(0.48, 0.45);
  shell.quadraticCurveTo(0.51, 0.43, 0.49, 0.33);
  shell.lineTo(0.45, 0.05);
  shell.quadraticCurveTo(0.43, 0, 0.41, 0.06);
  shell.lineTo(0.33, 0.25);
  shell.quadraticCurveTo(0.21, 0.18, -0.05, 0.31);
  shell.quadraticCurveTo(-0.35, 0.66, -0.47, 0.35);
  shell.quadraticCurveTo(-0.51, 0.29, -0.5, 0.4);
  shell.quadraticCurveTo(-0.43, 0.53, -0.38, 0.62);
  shell.closePath();

  const clipOpening = new Path();
  clipOpening.moveTo(-0.32, 0.64);
  clipOpening.lineTo(0.11, 0.64);
  clipOpening.quadraticCurveTo(0.25, 0.63, 0.29, 0.48);
  clipOpening.quadraticCurveTo(0.36, 0.36, 0.22, 0.38);
  clipOpening.quadraticCurveTo(0.06, 0.35, -0.12, 0.48);
  clipOpening.quadraticCurveTo(-0.29, 0.61, -0.32, 0.64);
  const cordHole = new Path();
  cordHole.absellipse(-0.421, 0.81, 0.027, 0.102, 0, Math.PI * 2);
  shell.holes.push(clipOpening, cordHole);

  return new ExtrudeGeometry(shell, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 5,
  }).translate(0, 0, -0.5);
}

const whistleProfile = whistleGeometry();

export const securityEquipmentForms = {
  detector({ size: [length, height, width] }, put) {
    const paddle = length * 0.63;
    // Garrett Super Scanner V 1165190. The coil is a broad ABS paddle with a
    // control shoulder and grooved rubber grip in the measured envelope.
    put(
      "rounded",
      (paddle - length) / 2,
      height * 0.4,
      0,
      paddle,
      height * 0.8,
      width,
      plastic,
    );
    put(
      "rounded",
      -length * 0.19,
      height * 0.8,
      0,
      length * 0.48,
      height * 0.11,
      width * 0.78,
      "#3d4140",
    );
    put(
      "rounded",
      length * 0.29,
      height / 2,
      0,
      length * 0.42,
      height,
      width * 0.52,
      rubber,
    );
    put(
      "rounded",
      length * 0.13,
      height * 0.53,
      0,
      length * 0.18,
      height * 0.93,
      width * 0.7,
      plastic,
    );
    // Molded grip ribs and an end cap make the handheld form readable on the desk.
    for (const x of [0.22, 0.25, 0.28])
      put(
        "box",
        x * length,
        height * 0.5,
        0,
        0.006,
        height * 0.78,
        width * 0.58,
        "#1e2221",
      );
    put(
      "rounded",
      length * 0.39,
      height * 0.5,
      0,
      length * 0.06,
      height,
      width * 0.55,
      "#252a29",
    );
    const panelY = height * 0.86;
    put("rounded", -0.014, panelY, 0, 0.044, 0.006, 0.027, "#171c1b");
    for (const [i, tint] of ["#5b9f68", "#c08b30", "#c33f3c"].entries())
      put(
        "box",
        -0.026 + i * 0.011,
        panelY + 0.004,
        0,
        0.006,
        0.003,
        0.008,
        tint,
      );
    // Three-way Audible / Off / Silent switch, interference button and the
    // yellow Garrett identification panel are separate tactile details.
    put(
      "rounded",
      -length * 0.015,
      height * 0.5,
      width * 0.36,
      0.012,
      0.006,
      0.006,
      "#87918d",
    );
    put(
      "rounded",
      length * 0.085,
      height * 0.5,
      -width * 0.32,
      0.009,
      0.005,
      0.006,
      "#68716e",
    );
    put(
      "box",
      -length * 0.025,
      height * 0.64,
      width * 0.31,
      0.033,
      0.004,
      0.002,
      "#c89d28",
    );
    put(
      "rounded",
      length * 0.19,
      height * 0.5,
      width * 0.29,
      0.016,
      0.011,
      0.007,
      "#1b1f1d",
    );
  },

  torch({ size: [length, headDiameter], barrelDiameter = 0.0216 }, put) {
    const tube = (x, size, diameter, tint) => {
      const segment = put(
        "cyl",
        x,
        headDiameter / 2,
        0,
        diameter,
        size,
        diameter,
        tint,
      );
      segment.rotation.z = Math.PI / 2;
    };
    tube(length * 0.04, length * 0.81, barrelDiameter, anodized);
    tube(-length * 0.38, length * 0.21, headDiameter, "#292d30");
    tube(-length * 0.4875, length * 0.025, headDiameter * 0.77, "#a1b3bf");
    tube(length * 0.39, length * 0.16, barrelDiameter * 1.04, "#272d31");
    tube(length * 0.472, length * 0.056, barrelDiameter * 0.64, rubber);
    for (const x of [-0.025, -0.018, 0.029, 0.034])
      tube(x * (length / 0.108), 0.002, barrelDiameter * 1.035, "#272d31");
    put(
      "rounded",
      length * 0.18,
      headDiameter * 0.7,
      headDiameter * 0.37,
      length * 0.4,
      0.004,
      0.005,
      "#1c2022",
    );
  },

  whistle({ size: [length, height, width] }, put) {
    const whistle = put("box", 0, 0, 0, length, height, width, "#f5830b");
    whistle.geometry = whistleProfile;
  },

  "key-box"({ size: [width, height, depth], style }, put) {
    if (style === "break-glass")
      return breakGlassBox(width, height, depth, put);
    const red = "#b12623";
    const front = depth / 2;
    const bodyFront = front - 0.005;
    put(
      "box",
      0,
      height / 2,
      (bodyFront - front) / 2,
      width,
      height,
      bodyFront + front,
      "#85201e",
    );
    put(
      "box",
      -0.001,
      height / 2,
      front - 0.0035,
      width - 0.006,
      height - 0.005,
      0.003,
      red,
    );
    for (const y of [0.19, 0.5, 0.81])
      put(
        "cyl",
        width * 0.47,
        height * y,
        front - 0.003,
        0.004,
        height * 0.19,
        0.004,
        red,
      );
    const keyholeX = -width * 0.28;
    const lock = put(
      "cyl",
      keyholeX,
      height * 0.52,
      front - 0.002,
      0.021,
      0.003,
      0.021,
      "#b4bbb8",
    );
    lock.rotation.x = Math.PI / 2;
    put(
      "box",
      keyholeX,
      height * 0.52,
      front - 0.00025,
      0.003,
      0.009,
      0.0005,
      "#373837",
    );
  },
};

// The shallow case leaves a cavity for the key, with the hammer on the front.
function breakGlassBox(width, height, depth, put) {
  const red = "#b12623",
    front = depth / 2,
    rim = width * 0.12,
    back = depth * 0.16,
    inset = rim / 12,
    keyZ = -depth / 8,
    keyX = -width * 0.12,
    bowY = height * 0.63,
    hammerX = width * 0.3,
    hammerY = height * 0.19,
    hammerHead = 0.012,
    hammerZ = front - 0.003;
  put(
    "box",
    0,
    height / 2,
    back / 2 - front,
    width - inset,
    height - inset,
    back,
    red,
  );
  // Recess the crossbars so their joints do not flicker and the hammer has
  // space in front of the lower bar.
  for (const side of [-1, 1])
    put(
      "box",
      (side * (width - rim)) / 2,
      height / 2,
      0,
      rim,
      height,
      depth,
      red,
    );
  const bottom = height * 0.26;
  for (const [y, span] of [
    [(bottom + inset) / 2, bottom - inset],
    [height - inset - rim / 2, rim],
  ])
    put("box", 0, y, -inset / 2, width - rim, span, depth * 0.7, red);
  put(
    "box",
    0,
    (bottom + height - rim) / 2,
    front - depth * 0.24,
    width - 2 * rim + inset,
    height - rim - bottom + inset * 2,
    depth * 0.05,
    "#cddde0",
    "glass",
  );
  const brass = "#8a7434",
    bow = 0.012,
    shaft = height * 0.18;
  const head = put("cyl", keyX, bowY, keyZ, bow, depth * 0.08, bow, brass);
  head.rotation.x = Math.PI / 2;
  put("box", keyX, bowY - shaft / 2, keyZ, bow / 3, shaft, depth * 0.05, brass);
  put(
    "box",
    keyX + bow / 5,
    bowY - shaft + bow / 6,
    keyZ,
    bow * 0.7,
    bow / 3,
    depth * 0.06,
    brass,
  );
  const pegDepth = keyZ - (back / 2 - front);
  put(
    "box",
    keyX,
    bowY + bow / 4,
    keyZ - pegDepth / 2,
    bow / 4,
    bow / 3,
    pegDepth,
    "#777d78",
  );
  const chainTop = bottom + 2 * inset,
    chainBottom = hammerY + hammerHead / 2,
    links = 4;
  for (let link = 0; link < links; link++)
    put(
      "box",
      hammerX,
      chainTop + ((chainBottom - chainTop) * link) / (links - 1),
      hammerZ + 0.0005 * (link % 2),
      link % 2 ? 0.003 : 0.004,
      0.004,
      0.003,
      "#b4bbb8",
    );
  put(
    "box",
    hammerX,
    height * 0.13,
    hammerZ - 0.001,
    0.008,
    height * 0.11,
    0.005,
    "#4a4f50",
  );
  put("box", hammerX, hammerY, hammerZ, 0.028, hammerHead, 0.005, "#4a4f50");
}
