const STEEL = "#687775";
const DARK = "#252a2b";
const PAPER = "#eee8cf";
const WOOD = "#8a6a45";

export const labObjectForms = {
  "density-column"({ size: [w, h, d] }, put) {
    put("cyl", 0, h * 0.02, 0, w, h * 0.04, d, DARK);
    put("box", 0, h * 0.5, -d * 0.36, w * 0.09, h * 0.93, d * 0.09, STEEL);
    // The water jacket, then the graded tube standing proud inside it.
    put("cyl", 0, h * 0.47, 0, w * 0.42, h * 0.82, d * 0.42, "#9fc0c4");
    put("cyl", 0, h * 0.93, 0, w * 0.2, h * 0.11, d * 0.2, "#cfe0dd");
    put("cyl", 0, h * 0.99, 0, w * 0.24, h * 0.02, d * 0.24, DARK);
    for (const [y, tint] of [
      [0.3, "#b5473a"],
      [0.46, "#d0a13c"],
      [0.62, "#4c7a57"],
      [0.73, "#3f5f8c"],
    ])
      put("sphere", 0, h * y, d * 0.21, w * 0.07, h * 0.022, d * 0.07, tint);
    for (const y of [0.1, 0.84])
      put("box", 0, h * y, -d * 0.18, w * 0.5, h * 0.025, d * 0.36, STEEL);
  },
  "microscope-camera"({ size: [w, h, d] }, put) {
    put("rounded", 0, h * 0.31, 0, w, h * 0.62, d, DARK);
    put("cyl", 0, h * 0.73, 0, w * 0.52, h * 0.22, d * 0.52, STEEL);
    put("cyl", 0, h * 0.92, 0, w * 0.36, h * 0.16, d * 0.36, DARK);
  },
  "light-tube"({ size: [w, h, d] }, put) {
    put("box", 0, h * 0.2, 0, w * 0.92, h * 0.4, d, "#8b7a58");
    put("rounded", 0, h * 0.68, 0, w * 0.94, h * 0.64, d * 0.55, PAPER);
    for (const side of [-1, 1])
      put(
        "box",
        side * w * 0.485,
        h * 0.68,
        0,
        w * 0.03,
        h * 0.5,
        d * 0.45,
        STEEL,
      );
  },
  hygrometer({ size: [w, h, d] }, put) {
    put("box", 0, h / 2, -d * 0.3, w, h, d * 0.4, WOOD);
    for (const side of [-1, 1]) {
      const x = side * w * 0.25;
      put("box", x, h * 0.57, -d * 0.07, w * 0.26, h * 0.72, d * 0.06, PAPER);
      put("cyl", x, h * 0.58, 0, w * 0.06, h * 0.68, d * 0.1, "#cfe0dd");
      put(
        "cyl",
        x,
        h * 0.45,
        d * 0.03,
        w * 0.03,
        h * 0.42,
        d * 0.07,
        "#a04236",
      );
      put("sphere", x, h * 0.22, d * 0.04, w * 0.11, h * 0.05, d * 0.2, STEEL);
    }
    // The wet bulb's wick runs down into its water cup.
    put(
      "cyl",
      w * 0.25,
      h * 0.15,
      d * 0.04,
      w * 0.08,
      h * 0.12,
      d * 0.16,
      PAPER,
    );
    put(
      "cyl",
      w * 0.25,
      h * 0.06,
      d * 0.1,
      w * 0.3,
      h * 0.11,
      d * 0.78,
      "#9fc0c4",
    );
  },
  "cutter-template"({ size: [w, h, d] }, put) {
    // Ten plates in a stack, the top one with its lifting knob.
    for (let i = 0; i < 10; i++)
      put(
        "box",
        0,
        h * (0.03 + i * 0.065),
        0,
        w,
        h * 0.055,
        d,
        i % 2 ? STEEL : "#8d9997",
      );
    put("cyl", 0, h * 0.74, 0, w * 0.12, h * 0.2, d * 0.12, DARK);
    put("sphere", 0, h * 0.9, 0, w * 0.24, h * 0.2, d * 0.24, DARK);
  },
  "dice-tray"({ size: [w, h, d] }, put) {
    put("box", 0, h * 0.1, 0, w, h * 0.2, d, "#4c635b");
    for (const side of [-1, 1])
      put("box", side * w * 0.48, h * 0.4, 0, w * 0.04, h * 0.8, d, "#4c635b");
    for (let i = 0; i < 6; i++) {
      const x = w * ((i % 3) - 1) * 0.22,
        z = d * (i < 3 ? -0.2 : 0.22);
      put("rounded", x, h * 0.6, z, w * 0.11, h * 0.8, d * 0.16, PAPER);
      put("cyl", x, h * 0.995, z, w * 0.025, h * 0.01, d * 0.036, DARK);
    }
  },
};
