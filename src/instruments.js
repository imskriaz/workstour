// Illustrative readouts, derived from the local simulated cycle; not OEM setpoints or measurements.
export function instrument(f, state) {
  const wave = Math.sin(state.phase * Math.PI * 2),
    run = state.running ? 1 : 0,
    id = f.template;
  const num = (v, n = 0) => v.toFixed(n);
  if (id === 57) return "Conditioning room   20 °C   /   65 % RH nominal";
  if (id === 63)
    return `Clarified stream   pH ${num(7.1 + wave * 0.08, 2)}   /   BOD: lab sample`;
  if (id === 61)
    return `Distribution meter   ${num(run * (61 + wave * 3))} % model load`;
  if (id === 62)
    return `Service header   ${num(run * (44 + wave * 4))} % model demand`;
  if (id === 45)
    return state.open
      ? "Closed process unavailable"
      : "Enclosure monitor   /   Model signal normal";
  const spec = {
    spinning: ["Take-up", 120 + id * 2, "rpm"],
    knit: ["Cylinder", 21, "rpm"],
    loom: ["Insertion", 320, "picks/min"],
    cut: ["Carriage", 4, "m/min"],
    wash: ["Drum", 19, "rpm"],
    web: ["Web travel", 7, "m/min"],
    finish: ["Feed travel", 8, "m/min"],
    sew: ["Stitch head", 1400, "st/min"],
    wet: ["Circulation", 62, "% demand"],
    pack: ["Transport", 3, "m/min"],
    power: ["Distribution", 54, "% load"],
    utility: ["Supply", 51, "% demand"],
    recycle: ["Feed drive", 24, "rpm"],
    lab: ["Sample stage", 46, "% stroke"],
    print: ["Web feed", 3, "m/min"],
    control: ["Bench cycle", 2, "Hz"],
    store: ["Transfer", 1.2, "m/min"],
    fibre: ["Feed drive", 34, "rpm"],
    trim: ["Indexing", 8, "cycles/min"],
    extrusion: ["Take-up", 185, "m/min"],
  };
  const [name, base, unit] = spec[f.family] || ["Cycle", 22, "%"];
  return `${name}   ${num(run * base * (1 + 0.022 * wave), base < 10 ? 1 : 0)} ${unit}   /   illustrative signal`;
}

// The coordinates are the sight glasses already built on these instruments.
// Synthetic values illustrate units and signal provenance inside the model.
export function meterSpec({ f, spec, id }) {
  const key = spec.key,
    n = parseInt(id, 10);
  const window = (face, channels, continuous = false) => ({
    face,
    channels,
    continuous,
  });
  if (key === "switchgear")
    return window(
      [-0.53, 1.68, 1.008, 0.244, 0.109],
      [
        ["Frequency", "Hz", 50, 0.015, 2],
        ["Power factor", "", 0.96, 0.006, 2],
      ],
      true,
    );
  if (key === "compressor")
    return window(
      [0.08, 1.52, 1.01, 0.48, 0.169],
      [["Motor load", "%", 64, 2, 0]],
      true,
    );
  const small = [0, 1.29, 0.274, 0.46, 0.104],
    standard = [0, 1.29, 0.475, 0.86, 0.104];
  if (key === "meter") {
    if (f.id === 63) {
      const groups = {
        5: [
          ["Outlet pH", "", 7.1, 0.09, 2],
          ["Online COD estimate", "mg/L", 39, 2, 0],
          ["BOD", "Laboratory sample"],
        ],
        6: [
          ["Sound level", "dB(A)", 74, 1.1, 1],
          ["Illuminance", "lx", 510, 4, 0],
          ["WBGT", "°C", 23, 0.3, 1],
          ["Dust", "mg/m³", 0.29, 0.01, 2],
        ],
        7: [
          ["Electrical demand", "kW", 327, 4.5, 1],
          ["Energy this shift", "kWh", 1654, 0, 0],
          ["Carbon inventory", "Factor required"],
        ],
      };
      return window(small, groups[n], true);
    }
    if (f.id === 45)
      return window(
        small,
        [
          ["Ozone monitor", "Model normal"],
          ["Door interlock", "Circuit healthy"],
        ],
        true,
      );
    if (f.id === 60)
      return window(
        small,
        [
          ["Vibration RMS", "mm/s", 1.9, 0.11, 1],
          ["Surface temperature", "°C", 37, 0.7, 1],
        ],
        true,
      );
    if (f.id === 46) return window(small, [["Moisture", "%", 6.4, 0.4, 1]]);
  }
  if (key === "tensile")
    return window(
      [0.73, 1.05, 0.408, 0.292, 0.096],
      [
        /burst/i.test(spec.title)
          ? ["Burst pressure", "kPa", 285, 4, 0]
          : [
              "Peak force",
              "N",
              f.id === 56 ? 6.2 : f.id === 48 ? 95 : 315,
              1,
              1,
            ],
      ],
    );
  if (key === "spectro")
    return window(standard, [
      f.id === 26
        ? ["Colour difference ΔE*ab", "", 0.82, 0.03, 2]
        : ["Absorbance", "AU", 0.381, 0.01, 3],
    ]);
  if (key === "analyzer") {
    if (f.id === 58)
      return window(
        [-0.17, 1.394, 0.458, 0.342, 0.05],
        [["Acquisition", "Trace stored"]],
      );
    return window(standard, [
      [
        ["Fibre length", "mm", 28.4, 0.3, 1],
        ["Neps", "count/g", 146, 2, 0],
        ["Yarn CVm", "%", 13.4, 0.3, 1],
        ["Classified faults", "events", 3, 0, 0],
      ][n - 1],
    ]);
  }
  return null;
}
