import * as T from "three";
import { H } from "../shared/campus.js";
import { COMPACT_SERVICE_PLOTS, SERVICE_PLOT } from "../core/yard-layout.js";
import { Batch, sign, label, text, wrap } from "./render-kit.js";

const steel = "#637b81",
  iron = "#304953",
  zinc = "#a4b2af";
const concrete = "#a9a39a",
  brick = "#985c47",
  brass = "#dcb45c";
const water = "#4e9398",
  fire = "#b04d3e";

// The yard services are authored for the campus that lists them; a site
// without them, or without a utilities building, has none drawn yet.
export function facilities(root, batch, addbox, targets, site) {
  if (!site.facilities.length || !site.service) return { update() {} };
  const places = Object.fromEntries(
    site.facilities.map((place) => [place.id, place]),
  );
  const animated = [];
  const near = (x, z, run) => animated.push({ x, z, run });
  const fixture = (x, y, z, w, h, l, color, surface = "metal") => {
    batch.box(x, y, z, w, h, l, color, surface);
    addbox(x, y, z, w, h, l);
  };
  const pipe = (from, to, color = zinc, diameter = 0.23) =>
    batch.beam(from, to, diameter, color);

  function fence(x, z, w, l) {
    const x0 = x - w / 2,
      x1 = x + w / 2;
    const z0 = z - l / 2,
      z1 = z + l / 2;
    for (const zz of [z0, z1]) {
      for (const y of [0.28, 0.98, 1.76])
        batch.box(x, y, zz, w, 0.05, 0.055, iron);
      for (let xx = x0; xx <= x1; xx += 0.58)
        batch.box(xx, 0.96, zz, 0.034, 1.76, 0.04, steel);
      addbox(x, 0.98, zz, w, 1.96, 0.1);
    }
    for (const xx of [x0, x1]) {
      for (const y of [0.28, 0.98, 1.76])
        batch.box(xx, y, z, 0.055, 0.05, l, iron);
      for (let zz = z0; zz <= z1; zz += 0.58)
        batch.box(xx, 0.96, zz, 0.04, 1.76, 0.034, steel);
      addbox(xx, 0.98, z, 0.1, 1.96, l);
    }
    for (const xx of [x0, x1])
      for (const zz of [z0, z1]) batch.box(xx, 1, zz, 0.13, 2, 0.13, iron);
  }

  function panel(id, lines, mapZ) {
    const p = places[id];
    const z = mapZ ?? p.z;
    fixture(p.x, 0.79, z + 0.19, 0.12, 1.58, 0.14, iron);
    fixture(p.x, 1.57, z + 0.065, 2.42, 1.36, 0.18, iron);
    const pages = [
      (c, w, h) => {
        c.fillStyle = iron;
        c.fillRect(0, 0, w, h);
        c.fillStyle = p.accent;
        c.fillRect(0, 0, w * 0.019, h);
        text(c, p.en, w * 0.07, h * 0.37, w * 0.066);
        text(c, p.bn, w * 0.07, h * 0.58, w * 0.047, "#d2dfd2");
        text(c, "E / view equipment", w * 0.07, h * 0.82, w * 0.04, p.accent);
      },
    ];
    pages.push((c, w, h) => {
      c.fillStyle = iron;
      c.fillRect(0, 0, w, h);
      text(c, p.en, w * 0.07, h * 0.17, w * 0.055, p.accent, 700);
      for (const [i, line] of lines.entries())
        wrap(
          c,
          line,
          w * 0.07,
          h * (0.34 + i * 0.165),
          w * 0.86,
          w * 0.032,
          h * 0.07,
          "#eeeeea",
          2,
        );
      text(c, "E / close", w * 0.07, h * 0.91, w * 0.033, p.accent);
    });
    const read = sign(root, p.x, 1.57, z - 0.027, 2.39, 1.33, pages[0], {
      ry: Math.PI,
      width: 540,
    });
    let shown = 0;
    read.userData.prompt = "Read the sign";
    read.userData.use = () => read.userData.redraw(pages[(shown ^= 1)]);
    targets.push(read);
  }

  // Register-derived campuses describe their service yards as data. The
  // compact regression park has a fixed installation below. Keep that choice
  // explicit because its treatment plant is named `water`, while the original
  // detail was authored with `etp`.
  if (site.slug !== "park") {
    const { width, depth } = SERVICE_PLOT;
    for (const place of site.facilities) {
      fixture(place.x, 0.1, place.z, width, 0.2, depth, concrete, "concrete");
      fence(place.x, place.z, width, depth);
      panel(place.id, [
        `${place.en} is a register-listed campus service.`,
        "Equipment and dimensions remain design values pending the site review.",
      ]);
    }
    return { update() {} };
  }

  // Reference electrical bay: radiator banks, ceramic bushings, bus supports and a standby set.
  const { power, boiler, water: treatment } = COMPACT_SERVICE_PLOTS;
  batch.box(
    power.x,
    0,
    power.z,
    power.width,
    0.18,
    power.depth,
    concrete,
    "concrete",
  );
  fence(power.x, power.z, power.width, 11.7);
  for (const x of [-45, -37]) {
    batch.box(x, 0.24, -21, 5, 0.45, 4.5, concrete, "concrete");
    batch.box(x, 1.5, -21, 3.5, 2.15, 2.24, steel, "metal");
    batch.box(x, 2.64, -21, 3.77, 0.18, 2.5, iron, "metal");
    for (const z of [-22.34, -19.66])
      for (let j = -7; j <= 7; j++)
        batch.box(x + j * 0.225, 1.49, z, 0.105, 1.54, 0.51, steel, "metal");
    for (const j of [-1, 0, 1]) {
      batch.cyl(x + j * 0.71, 3.26, -21.55, 0.17, 1.07, 0.17, zinc, "metal");
      for (let y = 2.91; y < 3.67; y += 0.115)
        batch.cyl(
          x + j * 0.71,
          y,
          -21.55,
          0.41,
          0.067,
          0.41,
          "#78594c",
          "enamel",
        );
      pipe(
        [x + j * 0.71, 3.8, -21.55],
        [x + j * 0.71, 4.3, -19],
        "#423e37",
        0.085,
      );
    }
    for (const xx of [x - 2, x + 2])
      batch.box(xx, 2.49, -19, 0.16, 4.98, 0.18, iron, "metal");
    batch.box(x, 4.36, -19, 4.2, 0.18, 0.19, iron, "metal");
  }
  batch.box(-23, 1.7, -20, 10.7, 3.35, 4.1, "#b6ac8b", "metal");
  batch.box(-23, 3.45, -20, 11.1, 0.2, 4.43, iron, "metal");
  for (let j = 0; j < 24; j++)
    batch.box(
      -28 + j * 0.43,
      1.72,
      -22.07,
      0.12,
      3.27,
      0.07,
      "#92876d",
      "metal",
    );
  for (const x of [-26.5, -23, -19.5]) {
    batch.box(x, 1.72, -22.15, 1.78, 2.66, 0.11, "#c5bb97", "enamel");
    batch.box(x + 0.65, 1.66, -22.23, 0.055, 0.36, 0.045, iron);
    for (let y = 0.97; y < 2.49; y += 0.16)
      batch.box(x, y, -22.23, 1.22, 0.042, 0.08, iron, "metal");
  }
  pipe([-25.6, 3.53, -19], [-25.6, 5.15, -19], iron, 0.4);
  batch.cyl(-25.6, 5.18, -19, 0.57, 0.08, 0.57, zinc, "metal");
  for (const x of [-15.8, -13.75, -11.7]) {
    batch.box(x, 1.48, -23.4, 1.57, 2.8, 1.27, steel, "metal");
    batch.box(x, 1.66, -24.06, 1.1, 0.47, 0.05, iron);
    batch.box(x - 0.28, 1.69, -24.116, 0.11, 0.105, 0.034, "#83ca91");
  }
  panel("power", [
    "Grid intake feeds the transformer bays.",
    "Switchgear distributes power to the mill.",
    "Enclosed standby generator at the east end.",
  ]);

  // Open-sided boiler house provides a view of its fire-tube shells and connected services.
  batch.box(
    boiler.x,
    0,
    boiler.z,
    boiler.width,
    0.18,
    boiler.depth,
    concrete,
    "concrete",
  );
  fence(boiler.x, boiler.z, boiler.width, 11.7);
  for (const x of [13, 23, 33])
    for (const z of [-24.9, -16.4])
      batch.box(x, 2.71, z, 0.18, 5.42, 0.19, steel, "metal");
  batch.box(23, 5.55, -20.7, 20.9, 0.24, 9.1, "#8a9690", "metal");
  for (let i = 0; i < 29; i++)
    batch.box(
      13.16 + i * 0.71,
      5.69,
      -20.7,
      0.09,
      0.06,
      9.12,
      "#b2bdb4",
      "metal",
    );
  for (const [x, z] of [
    [18, -20.4],
    [27.7, -20.4],
  ]) {
    batch.box(x, 0.26, z, 6.7, 0.44, 3.5, iron, "metal");
    const shell = "#7c8d87";
    batch.cyl(x, 1.88, z, 2.53, 5.1, 2.53, shell, "metal", 0, 0, Math.PI / 2);
    for (const j of [-1, 1]) {
      batch.cyl(
        x + j * 2.59,
        1.88,
        z,
        2.64,
        0.18,
        2.64,
        iron,
        "metal",
        0,
        0,
        Math.PI / 2,
      );
      batch.cyl(
        x + j * 2.71,
        1.88,
        z,
        2.25,
        0.11,
        2.25,
        shell,
        "metal",
        0,
        0,
        Math.PI / 2,
      );
    }
    batch.cyl(
      x - 3,
      1.82,
      z,
      1.05,
      0.56,
      1.05,
      brass,
      "enamel",
      0,
      0,
      Math.PI / 2,
    );
    batch.box(x - 2.85, 2.68, z, 0.54, 0.42, 0.72, "#dfbb81");
    pipe([x, 2.98, z], [x, 4.04, z], brass, 0.31);
    pipe([x, 4.04, z], [x, 4.04, -23.3], brass, 0.31);
    pipe([x + 2.2, 2.83, z], [x + 2.2, 3.6, z], zinc, 0.55);
    pipe([x + 2.2, 3.6, z], [x + 2.2, 3.6, -18.1], zinc, 0.55);
    batch.box(x + 2.2, 3.12, -17.48, 1.38, 1.9, 1.4, steel, "metal");
    batch.cyl(x + 2.2, 6.6, -17.48, 0.57, 5.29, 0.57, zinc, "metal");
    batch.cyl(x + 2.2, 9.25, -17.48, 0.75, 0.13, 0.75, iron, "metal");
  }
  pipe([13, 4.04, -23.3], [35.6, 4.04, -23.3], brass, 0.37);
  for (const x of [36.8, 40.4]) {
    batch.cyl(x, 1.34, -23.05, 1.94, 2.21, 1.94, zinc, "metal");
    batch.cyl(x, 2.48, -23.05, 0.68, 0.15, 0.68, iron, "metal");
    pipe([x, 2.55, -23.05], [x, 3.48, -23.05], steel, 0.22);
  }
  pipe([36.8, 3.46, -23.05], [43, 3.46, -23.05], steel);
  batch.box(45.6, 1.66, -20.36, 7.7, 3.24, 5.8, steel, "metal");
  batch.box(45.6, 3.37, -20.36, 7.89, 0.19, 6, iron);
  for (const x of [43.8, 47.4]) {
    batch.cyl(x, 3.49, -20.36, 2.78, 0.13, 2.78, iron, "metal");
    const rotor = new T.Group();
    rotor.position.set(x, 3.59, -20.36);
    root.add(rotor);
    const blades = new Batch(rotor);
    blades.cyl(0, 0, 0, 0.47, 0.17, 0.47, zinc);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      blades.box(
        Math.cos(a) * 0.73,
        0,
        Math.sin(a) * 0.73,
        1.13,
        0.08,
        0.27,
        zinc,
        "metal",
        0,
        -a + 0.13,
      );
    }
    blades.flush();
    near(x, -20.36, (time) => (rotor.rotation.y = time * 6));
  }
  panel("boiler", [
    "Packaged boilers feed the insulated steam header.",
    "Economizers recover heat from the flue gas.",
    "Cooling fans and compressed air are separate services.",
  ]);

  // Open channels and basins preserve the visible distinction between aeration and clarification.
  batch.box(
    treatment.x,
    0,
    treatment.z,
    treatment.width,
    0.16,
    treatment.depth,
    concrete,
    "concrete",
  );
  fence(treatment.x, treatment.z, treatment.width, 11.7);
  const tankWall = "#b5ad9f";
  function basin(x, z, w, l, tint) {
    batch.box(x, 0.43, z, w, 0.85, l, tankWall, "concrete");
    batch.box(x, 0.91, z, w - 0.33, 0.06, l - 0.34, tint, "water");
    for (const xx of [x - w / 2, x + w / 2])
      batch.box(xx, 1.02, z, 0.28, 0.54, l + 0.28, tankWall, "concrete");
    for (const zz of [z - l / 2, z + l / 2])
      batch.box(x, 1.02, zz, w, 0.54, 0.28, tankWall, "concrete");
  }
  basin(73.6, -21.5, 7, 7.9, "#648079");
  basin(82.8, -21.5, 9.15, 7.9, "#5b7e75");
  batch.box(83.1, 1.39, -21.5, 0.62, 0.15, 8.16, zinc, "metal");
  for (let z = -25.1; z < -17.8; z += 0.85)
    batch.box(83.1, 1.88, z, 0.09, 0.88, 0.085, brass);
  batch.box(83.1, 2.29, -21.5, 0.094, 0.07, 7.92, brass);
  pipe([71, 1.43, -25.56], [92.1, 1.43, -25.56], steel);
  for (const x of [71, 79.4, 86.8, 92.1])
    pipe([x, 1.43, -25.56], [x, 1.43, -23.86], steel);
  const ox = 94.15,
    oz = -21.05;
  batch.cyl(ox, 0.55, oz, 8.54, 1.1, 8.54, tankWall, "concrete");
  batch.cyl(ox, 1.175, oz, 7.99, 0.06, 7.99, water, "water");
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      x = ox + Math.cos(a) * 4.13,
      z = oz + Math.sin(a) * 4.13;
    batch.box(x, 1.16, z, 0.3, 0.48, 0.85, tankWall, "concrete", 0, -a);
  }
  const bridge = new T.Group();
  bridge.position.set(ox, 1.5, oz);
  root.add(bridge);
  const arm = new Batch(bridge);
  arm.box(2.06, 0, 0, 4.23, 0.13, 0.62, zinc, "metal");
  arm.cyl(0, -0.25, 0, 0.44, 1.17, 0.44, steel, "metal");
  for (const z of [-0.3, 0.3]) {
    arm.box(2.06, 0.63, z, 4.12, 0.067, 0.065, brass);
    for (let x = 0.12; x < 4.1; x += 0.69)
      arm.box(x, 0.34, z, 0.065, 0.63, 0.065, steel);
  }
  arm.box(3.93, 0.17, 0, 0.39, 0.36, 0.54, steel);
  arm.flush();
  near(ox, oz, (time) => (bridge.rotation.y = time * 0.09));

  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 4),
    new T.MeshStandardMaterial({ color: "#b0cec1", roughness: 0.87 }),
    76,
  );
  bubbles.userData.owned = true;
  bubbles.boundingSphere = new T.Sphere(new T.Vector3(82.8, 1.07, -21.5), 6.1);
  bubbles.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(bubbles);
  const position = new T.Object3D();
  const aerate = (time) => {
    for (let i = 0; i < bubbles.count; i++) {
      const f = (time * (0.79 + (i % 3) * 0.22) + i * 0.417) % 1;
      const x = 79.25 + (i % 11) * 0.71 + Math.sin(time + i) * 0.11;
      const z = -24.6 + Math.floor(i / 11) * 0.99 + Math.sin(i * 2) * 0.22;
      const r = 0.035 + 0.053 * Math.sin(f * Math.PI);
      position.position.set(x, 0.915 + f * 0.17, z);
      position.scale.set(r, r * 0.52, r);
      position.updateMatrix();
      bubbles.setMatrixAt(i, position.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  };
  aerate(0);
  near(83, -21, aerate);
  panel("water", [
    "Equalization evens out incoming wash water.",
    "Diffused air supports biological treatment.",
    "The clarifier settles solids before polishing.",
  ]);

  batch.box(107, 1.52, -20.4, 7.6, 3.03, 6.35, brick, "brick");
  batch.box(107, 3.15, -20.4, 8, 0.27, 6.9, "#bab6a3", "concrete");
  batch.box(107, 1.39, -23.6, 2.39, 2.74, 0.14, fire, "metal");
  for (let y = 0.2; y < 2.7; y += 0.23)
    batch.box(107, y, -23.69, 2.35, 0.041, 0.063, "#6f3c37", "metal");
  sign(
    root,
    107,
    2.79,
    -23.72,
    4.96,
    0.5,
    label("F64 / Fire pump house", places.fire.bn, iron, places.fire.accent),
    { ry: Math.PI, width: 520 },
  );
  for (const z of [-18.3, -21.8]) {
    batch.cyl(101.5, 1.77, z, 2.72, 3.5, 2.72, "#9fada9", "metal");
    batch.cyl(101.5, 3.54, z, 2.76, 0.11, 2.76, steel, "metal");
    pipe([101.5, 0.68, z], [104, 0.68, z], fire, 0.27);
  }

  // Grid-connected PV occupies the south half of D12's actual roof and leaves maintenance gaps.
  const d = site.service,
    roof = (d.last - d.first + 1) * H;
  for (const x of [-14, 1.7])
    for (let col = 0; col < 9; col++)
      for (let row = 0; row < 5; row++) {
        const xx = d.x + x + col * 1.47,
          z = d.z + 1.75 + row * 2.97;
        batch.box(xx, roof + 0.53, z, 1.39, 0.097, 2.31, zinc, "metal", 0.15);
        batch.box(
          xx,
          roof + 0.588,
          z,
          1.32,
          0.036,
          2.24,
          "#294c67",
          "photovoltaic",
          0.15,
        );
        if (col % 3 === 0) {
          batch.box(
            xx,
            roof + 0.27,
            z + 0.86,
            0.12,
            0.47,
            0.12,
            steel,
            "metal",
          );
          batch.box(
            xx,
            roof + 0.365,
            z - 0.86,
            0.12,
            0.67,
            0.12,
            steel,
            "metal",
          );
        }
      }
  for (const x of [d.x - 7.9, d.x + 7.8])
    for (let row = 0; row < 5; row++)
      batch.box(
        x,
        roof + 0.41,
        d.z + 1.75 + row * 2.97,
        12.9,
        0.1,
        0.09,
        steel,
        "metal",
      );
  for (const x of [d.x + 17.35, d.x + 18.46, d.x + 19.57])
    batch.box(x, roof + 0.68, d.z + 2.8, 0.84, 1.02, 0.51, "#bbc7c3", "metal");
  pipe(
    [d.x + 17.25, roof + 0.39, d.z + 3.02],
    [d.x + 19.98, roof + 0.39, d.z + 3.02],
    iron,
    0.11,
  );
  sign(
    root,
    d.x + 6.2,
    roof + 0.83,
    d.z + 19.47,
    12.4,
    0.57,
    label(
      "D12 / Rooftop solar",
      "Photovoltaics and string inverters",
      iron,
      places.solar.accent,
    ),
    { width: 580 },
  );

  const welfare = places.welfare;
  fixture(welfare.x, 1.57, welfare.z, 11.1, 3.14, 5.97, brick, "brick");
  batch.box(
    welfare.x,
    3.31,
    welfare.z,
    11.53,
    0.29,
    6.45,
    "#d4cbbb",
    "concrete",
  );
  batch.box(
    welfare.x,
    2.62,
    welfare.z - 3.25,
    10.32,
    0.14,
    1.03,
    steel,
    "metal",
  );
  for (const dx of [-3.66, 3.66]) {
    batch.box(
      welfare.x + dx,
      1.63,
      welfare.z - 3.01,
      2.27,
      1.18,
      0.11,
      "#7e9ea0",
      "metal",
    );
    batch.box(
      welfare.x + dx,
      1.63,
      welfare.z - 3.08,
      0.073,
      1.21,
      0.07,
      steel,
      "metal",
    );
  }
  batch.box(
    welfare.x,
    1.1,
    welfare.z - 3.02,
    1.5,
    2.2,
    0.13,
    "#527269",
    "metal",
  );
  sign(
    root,
    welfare.x,
    2.85,
    welfare.z - 3.05,
    8.9,
    0.46,
    label(welfare.en, welfare.bn, iron, welfare.accent),
    { ry: Math.PI, width: 720 },
  );
  panel(
    "welfare",
    [
      "First-aid and welfare facilities serve the campus.",
      "See the campus directory at the south gate.",
    ],
    95.5,
  );

  return {
    update(time, player) {
      for (const { x, z, run } of animated)
        if (Math.hypot(x - player.x, z - player.z) < 78) run(time);
    },
  };
}
