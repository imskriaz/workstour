import { LatheGeometry, Vector2 } from "three";

const PAPER = "#eee8cf";
const STEEL = "#687775";
const TAG = "#dcc591";

// A continuous linen shell on an adjustable stand. The ring heights and
// elliptical section proportions are design values, not a sizing standard.
const dressProfile = new LatheGeometry(
  [
    [0, 0.523],
    [0.34, 0.523],
    [0.35, 0.567],
    [0.344, 0.603],
    [0.314, 0.647],
    [0.259, 0.691],
    [0.25, 0.709],
    [0.259, 0.738],
    [0.291, 0.77],
    [0.323, 0.807],
    [0.324, 0.832],
    [0.36, 0.865],
    [0.371, 0.89],
    [0.35, 0.903],
    [0.132, 0.936],
    [0.104, 0.949],
    [0.104, 0.985],
    [0, 0.985],
  ].map(([radius, height]) => new Vector2(radius, height)),
  40,
);
dressProfile.scale(1, 1, 0.78);

export const sampleObjectForms = {
  "bound-book"({ size: [w, h, d], recordVariant }, put, page) {
    if (recordVariant) {
      // Exposed writing sheet above the sewn sections. Keep the writing
      // surface clear of the spine and omit the closed cover and label.
      put("box", 0, h * 0.05, 0, w, h * 0.1, d, "#184540");
      put("rounded", -w * 0.46, h * 0.49, 0, w * 0.08, h * 0.98, d, "#22534b");
      const x = w * 0.027,
        width = w * 0.9,
        depth = d * 0.966;
      const count = 14;
      const stack = (h * 0.87) / count;
      for (let i = 0; i < count; i++) {
        const edge = (i % 3) * 0.00035;
        put(
          "box",
          x,
          h * 0.1 + (i + 0.5) * stack,
          0,
          width - edge,
          stack,
          depth - edge,
          ["#d6c9a5", "#e7ddbf", "#eee5ce"][i % 3],
        );
      }
      for (const z of [-0.4, -0.37, 0.37, 0.4])
        put(
          "box",
          -w * 0.46,
          h * 0.983,
          d * z,
          w * 0.066,
          h * 0.015,
          d * 0.009,
          "#c6a869",
        );
      page(h, width, depth, x);
      return;
    }
    for (const y of [0.09, 0.91])
      put("box", 0, h * y, 0, w, h * 0.18, d, "#385c55");
    put("box", 0, h / 2, 0, w * 0.94, h * 0.66, d * 0.96, PAPER);
    put("rounded", -w * 0.47, h / 2, 0, w * 0.06, h, d, "#385c55");
    put(
      "box",
      w * 0.06,
      h - 0.0002,
      -d * 0.12,
      w * 0.54,
      0.001,
      d * 0.24,
      PAPER,
    );
  },
  binder({ size: [w, h, d] }, put) {
    const cover = "#324c69";
    for (const y of [0.06, 0.94])
      put("box", 0, h * y, 0, w, h * 0.12, d, cover);
    put("rounded", -w * 0.44, h / 2, 0, w * 0.12, h, d, cover);
    put("box", w * 0.03, h * 0.38, 0, w * 0.85, h * 0.57, d * 0.92, PAPER);
    for (const z of [-d * 0.28, 0, d * 0.28])
      put("cyl", -w * 0.31, h * 0.63, z, w * 0.08, h * 0.35, d * 0.04, STEEL);
    put(
      "box",
      w * 0.06,
      h - 0.0002,
      -d * 0.12,
      w * 0.54,
      0.001,
      d * 0.24,
      PAPER,
    );
  },
  "range-presentation-binder"({ size: [w, h, d] }, put) {
    const cover = "#36556d";
    put("box", 0, h * 0.06, 0, w, h * 0.12, d, cover);
    put("box", 0, h * 0.94, 0, w, h * 0.12, d, cover);
    put("rounded", -w * 0.44, h / 2, 0, w * 0.12, h, d, cover);
    put("box", w * 0.03, h * 0.39, 0, w * 0.85, h * 0.58, d * 0.92, PAPER);
    put(
      "box",
      w * 0.08,
      h * 0.86,
      -d * 0.12,
      w * 0.56,
      h * 0.08,
      d * 0.24,
      "#d7c391",
    );
    for (const [x, colour] of [
      [-w * 0.24, "#c88d61"],
      [-w * 0.04, "#7fa7a6"],
      [w * 0.16, "#c1a85f"],
      [w * 0.36, "#8c9cba"],
    ])
      put("box", x, h * 0.95, -d * 0.09, w * 0.12, h * 0.1, d * 0.2, colour);
    for (const z of [-d * 0.28, 0, d * 0.28])
      put("cyl", -w * 0.31, h * 0.63, z, w * 0.08, h * 0.35, d * 0.04, STEEL);
  },
  "tech-pack-binder"({ size: [w, h, d] }, put) {
    const cover = "#3d5365";
    put("box", 0, h * 0.06, 0, w, h * 0.12, d, cover);
    put("box", 0, h * 0.94, 0, w, h * 0.12, d, cover);
    put("rounded", -w * 0.44, h / 2, 0, w * 0.12, h, d, cover);
    put("box", w * 0.03, h * 0.4, 0, w * 0.85, h * 0.6, d * 0.92, PAPER);
    put(
      "box",
      w * 0.09,
      h * 0.84,
      -d * 0.12,
      w * 0.58,
      h * 0.08,
      d * 0.24,
      "#d6c28e",
    );
    for (const [x, colour] of [
      [-w * 0.22, "#8aa9ac"],
      [-w * 0.02, "#c6a56d"],
      [w * 0.18, "#9b7280"],
    ])
      put("box", x, h * 0.93, -d * 0.09, w * 0.11, h * 0.08, d * 0.2, colour);
    for (const z of [-d * 0.28, 0, d * 0.28])
      put("cyl", -w * 0.31, h * 0.63, z, w * 0.08, h * 0.35, d * 0.04, STEEL);
  },
  "stock-box"({ size: [w, h, d], style }, put) {
    const tag = style === "tags";
    const contents = {
      "badge-stock": ["#577b83", "#829299", "#adbbbe"],
      swatches: ["#adc2ad", "#bf9c85", "#8597a3"],
      trims: ["#d4c19b", "#ae9c78", "#c3b39c"],
      "sample-bags": ["#ddd4bc", "#b5b5a4", "#c9dad6"],
    }[style];
    tray(w, h, d, put, tag ? "#71553c" : "#435b5f");
    for (let i = 0; i < 6; i++) {
      const z = d * (i - 2.5) * 0.125;
      put(
        "box",
        0,
        h * 0.48,
        z,
        w * 0.8,
        h * (tag ? 0.56 : 0.78),
        d * 0.105,
        contents?.[i % 3] ?? (tag ? TAG : PAPER),
      );
      if (style === "trims")
        for (const x of [-w * 0.14, w * 0.14])
          put("cyl", x, h * 0.88, z, w * 0.09, h * 0.07, d * 0.086, "#6b5b4f");
      put(
        "box",
        -w * 0.2,
        h * (tag ? 0.77 : 0.88),
        z,
        w * 0.21,
        h * 0.035,
        d * 0.09,
        tag ? "#725b42" : ["#688077", "#7f9187", "#526d63"][i % 3],
      );
    }
  },
  "tile-set"({ size: [w, h, d] }, put) {
    tray(w, h, d, put, "#50585a");
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 5; col++) {
        const tone = ["#ded9c4", "#a8a583", "#7b9290", "#928581", "#505c60"];
        put(
          "rounded",
          w * (col - 2) * 0.17,
          h * 0.47,
          d * (row - 1.5) * 0.21,
          w * 0.135,
          h * 0.54,
          d * 0.155,
          tone[(col + row) % tone.length],
        );
      }
  },
  "ruler-set"({ size: [w, h, d] }, put) {
    put("box", 0, h * 0.25, -d * 0.33, w, h * 0.5, d * 0.27, "#d3b66f");
    for (let mark = 0; mark < 13; mark++)
      put(
        "box",
        w * (mark - 6) * 0.073,
        h * 0.51,
        -d * 0.315,
        w * 0.005,
        h * 0.07,
        d * (mark % 2 ? 0.06 : 0.12),
        "#57493c",
      );
    const curve = [
      [-0.43, 0.08],
      [-0.2, 0.11],
      [0.03, 0.18],
      [0.23, 0.3],
      [0.37, 0.45],
    ];
    for (let i = 1; i < curve.length; i++) {
      const [x0, z0] = curve[i - 1],
        [x1, z1] = curve[i];
      const dx = w * (x1 - x0),
        dz = d * (z1 - z0);
      const part = put(
        "rounded",
        (w * (x0 + x1)) / 2,
        h * 0.32,
        (d * (z0 + z1)) / 2,
        Math.hypot(dx, dz) + w * 0.02,
        h * 0.64,
        d * 0.09,
        "#b3bb9d",
      );
      part.rotation.y = -Math.atan2(dz, dx);
    }
  },
  "dress-form"({ size: [w, h, d] }, put) {
    const chrome = "#a4a6a0";
    for (const sign of [-1, 1]) {
      const arm = put(
        "rounded",
        0,
        h * 0.035,
        0,
        w * 0.94,
        0.024,
        0.035,
        STEEL,
      );
      arm.rotation.y = sign * Math.atan2(d, w);
      for (const end of [-1, 1]) {
        const x = end * w * 0.47 * Math.cos(arm.rotation.y);
        const z = -x * Math.tan(arm.rotation.y);
        put("cyl", x, h * 0.026, z, 0.018, h * 0.025, 0.018, chrome);
        put("cyl", x, 0.021, z, 0.042, 0.024, 0.042, "#353835").rotation.z =
          Math.PI / 2;
      }
    }
    put("cyl", 0, h * 0.17, 0, 0.044, h * 0.31, 0.044, STEEL);
    put("cyl", 0, h * 0.42, 0, 0.03, h * 0.24, 0.03, chrome);
    put("cyl", 0, h * 0.32, 0, 0.057, 0.044, 0.057, "#383c3c");
    put("box", 0.036, h * 0.32, 0, 0.046, 0.016, 0.024, "#383c3c");
    const torso = put("cyl", 0, 0, 0, w, h, d, "#c6b399");
    torso.geometry = dressProfile;
    put("cyl", 0, h * 0.523, 0, w * 0.69, h * 0.009, d * 0.535, STEEL);
    put("cyl", 0, h * 0.987, 0, w * 0.215, h * 0.018, d * 0.235, "#845439");
    put("cyl", 0, h * 0.998, 0, w * 0.16, h * 0.004, d * 0.175, STEEL);
    for (const side of [-1, 1]) {
      put(
        "cyl",
        side * w * 0.368,
        h * 0.865,
        0,
        h * 0.065,
        w * 0.026,
        d * 0.265,
        "#987961",
      ).rotation.z = Math.PI / 2;
    }
  },
  "tape-tray"({ size: [w, h, d] }, put) {
    tray(w, h, d, put, "#4c635b");
    for (const z of [-d * 0.23, d * 0.23])
      for (let col = 0; col < 5; col++) {
        const x = w * (col - 2) * 0.176;
        put("cyl", x, h * 0.5, z, w * 0.139, h * 0.6, d * 0.29, "#dbb651");
        put("cyl", x, h * 0.803, z, w * 0.095, h * 0.02, d * 0.19, "#6d653b");
        put("cyl", x, h * 0.817, z, w * 0.06, h * 0.02, d * 0.12, "#dbb651");
      }
  },
  "wall-board"({ size: [w, h, d], style }, put) {
    // End the backing at the back of the sheet. Coincident front faces shimmer.
    put("box", 0, h / 2, -d * 0.02, w, h, d * 0.96, STEEL);
    put("box", 0, h * 0.5, d * 0.48, w * 0.94, h * 0.91, d * 0.04, PAPER);
    if (style === "fit-comments") {
      for (let i = 0; i < 3; i++) {
        const x = w * (i - 1) * 0.28;
        put(
          "box",
          x,
          h * 0.55,
          d * 0.502,
          w * 0.23,
          h * 0.55,
          d * 0.006,
          ["#dbd6b4", "#b6c8bd", "#cbbda9"][i],
        );
        for (let line = 0; line < 4; line++)
          put(
            "box",
            x,
            h * (0.39 + line * 0.08),
            d * 0.506,
            w * 0.16,
            h * 0.009,
            d * 0.004,
            STEEL,
          );
      }
    } else if (style === "control-chart") {
      controlChart(w, h, d, put);
    } else {
      put(
        "box",
        0,
        h * 0.78,
        d * 0.5,
        w * 0.83,
        h * 0.11,
        d * 0.006,
        "#526e6d",
      );
      for (let i = 0; i < 6; i++) {
        put(
          "box",
          0,
          h * (0.22 + i * 0.094),
          d * 0.5,
          w * 0.83,
          h * 0.009,
          d * 0.006,
          STEEL,
        );
        put(
          "box",
          w * (i - 2.5) * 0.162,
          h * 0.46,
          d * 0.5,
          w * 0.005,
          h * 0.48,
          d * 0.006,
          STEEL,
        );
      }
    }
  },
};

// A centre line between two limits, with subgroup points about it.
function controlChart(w, h, d, put) {
  for (const [y, tint] of [
    [0.76, "#a04236"],
    [0.5, "#526e6d"],
    [0.24, "#a04236"],
  ])
    put("box", 0, h * y, d * 0.5, w * 0.83, h * 0.012, d * 0.006, tint);
  [0.55, 0.45, 0.62, 0.5, 0.36, 0.58, 0.48, 0.66].forEach((y, i) => {
    const x = w * (i - 3.5) * 0.1;
    put("box", x, h * y, d * 0.534, w * 0.022, h * 0.03, d * 0.007, "#233a34");
  });
}

function tray(w, h, d, put, tint) {
  const rim = 0.012;
  put("box", 0, h * 0.09, 0, w, h * 0.18, d, tint);
  for (const side of [-1, 1]) {
    put("box", (side * (w - rim)) / 2, h / 2, 0, rim, h, d, tint);
    put("box", 0, h * 0.37, (side * (d - rim)) / 2, w, h * 0.74, rim, tint);
  }
}
