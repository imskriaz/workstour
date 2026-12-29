const DARK = "#252a2b";

export function co2Extinguisher({ size: [w, h, d], style }, put) {
  const stand = style === "stand";
  const x = stand ? 0 : -(w - d) / 2;
  const base = stand ? 0.05 : 0;
  const body = stand ? Math.min(0.62, h - 0.18) : h * 0.8;
  const neck = stand ? 0.07 : h * 0.08;
  if (stand) {
    // The cradle and base plate keep the Sample room's cylinder upright.
    const plate = Math.min(w, d) * 0.86;
    put("box", 0, base / 2, 0, plate, base, plate, DARK);
    put(
      "box",
      d * 0.28,
      base + body * 0.43,
      0,
      0.035,
      body * 0.78,
      0.035,
      DARK,
    );
    put(
      "box",
      0,
      base + body * 0.2,
      d * 0.28,
      plate * 0.72,
      0.035,
      0.035,
      DARK,
    );
  } else {
    // The wall plate carries the cylinder via the upper cradle.
    put("box", x, h * 0.62, -d * 0.45, d * 0.58, h * 0.22, d * 0.1, DARK);
  }
  const red = stand ? "#c9362b" : "#b3342b";
  const bandBottom = h * 0.585;
  const bandTop = h * 0.655;
  // Use consecutive rings so the dark band and red paint share no surface.
  const rings = stand
    ? [[0, body, red]]
    : [
        [0, bandBottom, red],
        [bandBottom, bandTop, DARK],
        [bandTop, body, red],
      ];
  for (const [bottom, top, color] of rings)
    put(
      "cyl",
      x,
      base + (bottom + top) / 2,
      0,
      stand ? Math.min(0.18, w * 0.56) : d,
      top - bottom,
      stand ? Math.min(0.18, d * 0.56) : d,
      color,
    );
  put(
    "cyl",
    x,
    base + body + neck / 2,
    0,
    stand ? 0.07 : d * 0.3,
    neck,
    stand ? 0.07 : d * 0.3,
    stand ? DARK : "#687775",
  );
  if (stand) {
    put("box", 0, h - 0.08, 0, w * 0.38, 0.04, d * 0.26, DARK);
    put("box", -w * 0.18, h - 0.13, 0, w * 0.28, 0.04, d * 0.18, DARK);
    return;
  }
  put("sphere", x, body, 0, d, h * 0.1, d, red);
  put("box", x, h * 0.93, 0, d * 0.75, h * 0.025, d * 0.25, DARK);
  put("box", x, h * 0.988, 0, d * 0.65, h * 0.024, d * 0.2, DARK);
  put("box", w * 0.12, h * 0.89, 0, w * 0.46, h * 0.022, d * 0.14, DARK);
  put("cyl", w * 0.36, h * 0.7, 0, w * 0.06, h * 0.38, d * 0.14, DARK);
  put("cyl", w * 0.38, h * 0.46, 0, w * 0.18, h * 0.12, d * 0.5, DARK);
  put("cyl", w * 0.38, h * 0.37, 0, w * 0.24, h * 0.08, d * 0.65, DARK);
}

export function dryPowderParts(
  { length, height, width, style },
  { steel, black, white },
  put,
) {
  put(
    0,
    height * 0.38,
    0,
    length,
    height * 0.76,
    width * 0.8,
    "#be382f",
    "enamel",
    style === "wall-bracket" ? "cyl" : "rounded",
  );
  put(0, height * 0.82, 0, length * 0.44, height * 0.14, width * 0.42, steel);
  put(0, height * 0.96, 0, length * 0.7, height * 0.08, width * 0.32, black);
  if (style === "wall-bracket") {
    put(
      0,
      height * 0.57,
      -width * 0.44,
      length * 0.58,
      height * 0.22,
      width * 0.12,
      steel,
      "metal",
    );
    put(
      length * 0.4,
      height * 0.59,
      width * 0.24,
      length * 0.1,
      height * 0.43,
      width * 0.09,
      black,
      "enamel",
      "rounded",
    );
    put(
      length * 0.24,
      height * 0.8,
      width * 0.18,
      length * 0.39,
      height * 0.028,
      width * 0.12,
      black,
    );
    put(
      0,
      height * 0.42,
      width * 0.401,
      length * 0.39,
      height * 0.18,
      width * 0.008,
      white,
    );
  }
}
