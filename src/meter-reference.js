import * as T from "three";
import { sign, solid, text } from "./render-kit.js";

// Reference envelopes are in millimetres. Component dimensions, finishes,
// cable routing and sample placement are designs, not installation surveys.
const ink = 0x19232c,
  rubber = 0x10161b,
  graphite = 0x384550,
  shell = 0xe4e8ea,
  alloy = 0xa8b7c0,
  blue = 0x25a6da,
  red = 0xe33328;
const curved = (g, ...args) => solid(g, "rounded", ...args);
const pin = (g, ...args) => solid(g, "cyl", ...args);
const sides = [-1, 1];

function section(root, name) {
  const group = new T.Group();
  group.name = name;
  group.scale.setScalar(0.001);
  root.add(group);
  return group;
}

function part(group, geometry, color, x, y, z, finish = {}) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, roughness: 0.44, ...finish }),
  );
  mesh.userData.owned = true;
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function profile(group, shape, depth, color, x, y, z) {
  return part(
    group,
    new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
    color,
    x,
    y,
    z,
  );
}

function feet(group, x, z, diameter, height) {
  for (const side of sides)
    for (const end of sides)
      pin(
        group,
        side * x,
        height / 2,
        end * z,
        diameter,
        height,
        diameter,
        rubber,
      );
}

// Gazipur Agricultural University lists an Orion Versa Star benchtop pH meter.
// https://gau.edu.bd/dwmcl/lab-instruments/
// Thermo Scientific, pp. 40, 71 and 93: electrode in buffer, LCD and meter size.
// https://tools.thermofisher.com/content/sfs/manuals/UM-68X006501-VERSASTAR-RevA-WEB.pdf
// Rear modules and attached electrode holder:
// https://documents.thermofisher.com/TFS-Assets/LED/Specification-Sheets/S-VERSASTAR-E-multiparameter-meter.pdf
function phMeter(root) {
  const body = section(root, "Benchtop pH meter");
  const width = 240,
    depth = 282,
    height = 95,
    foot = 6;
  const rear = -depth / 2;
  const slope = (height - 32) / 216;
  // A common sloping surface keeps every key and the LCD flush with the case.
  const side = new T.Shape();
  side.moveTo(rear, foot);
  side.lineTo(-rear, foot);
  side.lineTo(-rear, height - 8);
  side.lineTo(93, height - 8);
  side.lineTo(-123, 24);
  side.quadraticCurveTo(rear, 22, rear, foot);
  profile(body, side, width, ink, -width / 2, 0, 0).rotation.y = Math.PI / 2;
  feet(body, 91, 110, 23, foot);
  const panel = new T.Group();
  panel.position.set(0, 24 + 123 * slope, 0);
  panel.rotation.x = Math.atan(slope);
  body.add(panel);
  curved(panel, 0, 0, 15, 226, 8, 215, graphite);
  curved(panel, 0, 4, -27, 177, 7, 127, rubber);
  curved(panel, 0, 7, -27, 146, 3, 94, 0x98b6c0);
  if (typeof document !== "undefined") {
    sign(panel, 0, 8.6, -27, 138, 88, (ctx, w, h) => {
      ctx.fillStyle = "#eaf8fb";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#156285";
      ctx.fillRect(0, 0, w, 76);
      text(ctx, "pH", 28, 56, 51);
      text(ctx, "DEMO", w - 160, 53, 39);
      text(ctx, "7.000", 27, 270, 179, "#172c3a");
      text(ctx, "25.0 °C", 33, h - 38, 58, "#146489");
    }).rotation.x = -Math.PI / 2;
  }
  for (let i = -2; i <= 2; i++) {
    curved(panel, i * 33, 6, 44, 31, 5, 15, ink);
    curved(panel, i * 33, 8.6, 41, 22, 0.6, 2, blue);
  }
  for (let row = 0; row < 3; row++)
    for (let column = 0; column < 4; column++) {
      const x = (column - 1.5) * 26,
        z = 65 + row * 20;
      pin(panel, x, 6, z, 18, 5, 16, column === 1 && row === 1 ? blue : ink);
      curved(panel, x, 8.6, z, 7, 0.5, 1.5, shell);
    }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 43;
    curved(body, x, height - 11, rear + 22, 40, 22, 41, graphite);
    for (let k = 0; k < 4; k++)
      curved(body, x, height - 1, rear + 10 + k * 4, 34, 2, 2, rubber);
  }

  const arm = section(root, "Electrode arm and probe");
  const post = -158,
    probe = -212,
    sampleZ = 52;
  curved(arm, -137, 13, -91, 76, 13, 49, graphite);
  pin(arm, post, 23, -91, 37, 21, 37, ink);
  pin(arm, post, 108, -91, 12, 166, 12, alloy);
  pin(arm, post, 187, -91, 17, 10, 17, rubber);
  pin(arm, post, 153, -91, 33, 44, 33, graphite);
  pin(arm, post + 21, 153, -91, 22, 15, 22, ink).rotation.z = Math.PI / 2;
  const reach = new T.Group();
  reach.position.set(post, 154, -91);
  reach.rotation.y = Math.atan2(probe - post, sampleZ + 91);
  arm.add(reach);
  const length = Math.hypot(probe - post, sampleZ + 91);
  curved(reach, 0, 0, length / 2, 22, 17, length, ink);
  for (const s of sides)
    curved(reach, s * 7, 8, length / 2, 3, 4, length, graphite);
  pin(arm, probe, 154, sampleZ, 41, 18, 41, graphite);
  pin(arm, probe, 156, sampleZ, 21, 26, 21, ink);
  pin(arm, probe, 178, sampleZ, 17, 23, 17, blue);
  pin(arm, probe, 192, sampleZ, 9, 9, 9, rubber);
  pin(arm, probe, 86, sampleZ, 12, 122, 12, shell);
  pin(arm, probe, 32, sampleZ, 13, 12, 13, blue);
  solid(arm, "sphere", probe, 24, sampleZ, 10, 12, 10, alloy);
  const plug = -64.5;
  pin(arm, plug, 82, rear - 6, 14, 15, 14, alloy).rotation.x = Math.PI / 2;
  const lead = new T.CatmullRomCurve3(
    [
      [probe, 195, sampleZ],
      [probe, 221, 44],
      [-181, 203, -25],
      [-185, 170, -108],
      [-147, 116, -159],
      [plug, 85, rear - 33],
      [plug, 82, rear - 12],
    ].map((p) => new T.Vector3(...p)),
  );
  part(arm, new T.TubeGeometry(lead, 56, 2.5, 8), rubber, 0, 0, 0);

  const beaker = section(root, "Sample beaker");
  const glass = {
    transparent: true,
    opacity: 0.26,
    roughness: 0.12,
    depthWrite: false,
  };
  const outline = [
    [0, 0],
    [34, 0],
    [36, 3],
    [36, 92],
    [38, 94],
    [38, 96],
    [34, 94],
    [34, 4],
    [0, 4],
  ];
  part(
    beaker,
    new T.LatheGeometry(
      outline.map((p) => new T.Vector2(...p)),
      48,
    ),
    0x9fcfda,
    probe,
    0,
    sampleZ,
    glass,
  );
  part(
    beaker,
    new T.CylinderGeometry(33.8, 33.8, 56, 48),
    0x45b2ca,
    probe,
    32,
    sampleZ,
    { ...glass, opacity: 0.56 },
  ).renderOrder = -1;
  for (const y of [3, 95])
    part(
      beaker,
      new T.TorusGeometry(y === 3 ? 35 : 37, 1.3, 8, 48),
      alloy,
      probe,
      y,
      sampleZ,
    ).rotation.x = Math.PI / 2;
  for (let i = 1; i <= 8; i++)
    curved(
      beaker,
      probe,
      i * 10,
      sampleZ + 36,
      i % 2 ? 7 : 15,
      1.4,
      1.3,
      graphite,
    );
}

// NITER's Central Research Lab names the Datacolor Spectro 1050 for shade
// comparisons and reflectance curves. This is the textile colour instrument.
// https://niter.edu.bd/research/central-research-lab/
// Datacolor horizontal envelope, sample arm, camera LCD and aperture:
// https://www.datacolor.com/business-solutions/product/spectro-1000/
// https://www.datacolor.com/wp-content/uploads/2022/04/015-400672-Spectro-700_750_1000_1050-User-guide-Rev-B.pdf
function spectrophotometer(root) {
  const body = section(root, "Spectrophotometer housing");
  const half = 312.4 / 2,
    depth = 416.6,
    totalDepth = 464.8,
    height = 388.6;
  const front = depth / 2,
    top = height - 48,
    foot = 17;
  const arch = new T.Shape();
  arch.moveTo(-half, foot);
  arch.lineTo(half, foot);
  arch.lineTo(half, top - 45);
  arch.quadraticCurveTo(half, top, half - 45, top);
  arch.lineTo(-half + 45, top);
  arch.quadraticCurveTo(-half, top, -half, top - 45);
  arch.closePath();
  feet(body, 117, 159, 32, foot);
  // Split the shell at the cover seam and colour band so they wrap around
  // the curved shoulders without coplanar overlays.
  const back = -front + 4;
  let start = back;
  for (const [length, color] of [
    [front - back - 122, shell],
    [1.5, graphite],
    [69.5, shell],
    [12, red],
    [39, shell],
  ]) {
    profile(body, arch, length, color, 0, 0, start);
    start += length;
  }
  for (let i = 0; i < 12; i++)
    curved(body, 0, 115 + i * 10, back, 171, 4, 2, graphite);
  curved(body, 0, 65, back, 167, 50, 3, ink);
  for (const x of [-56, -19, 18, 55])
    curved(body, x, 65, back - 2, 24, 18, 4, rubber);

  const display = section(root, "Sample viewer");
  const hood = new T.Shape();
  hood.moveTo(-48, 0);
  hood.lineTo(0, height - top);
  hood.lineTo(48, 0);
  hood.closePath();
  profile(display, hood, 96, shell, -48, top, 133).rotation.y = Math.PI / 2;
  const lcd = new T.Group();
  lcd.position.set(0, top + 24, 157);
  lcd.rotation.x = -Math.PI / 4;
  display.add(lcd);
  curved(lcd, 0, 0, 0, 78, 58, 4, graphite);
  curved(lcd, 0, 0, 2, 71, 53, 2, 0x829aa4);
  const holder = section(root, "Reflectance port and hinged sample arm");
  const axis = 207,
    armFront = totalDepth - front;
  const disc = (x, y, z, diameter, thickness, color) =>
    part(
      holder,
      new T.CylinderGeometry(diameter / 2, diameter / 2, thickness, 48),
      color,
      x,
      y,
      z,
    ).rotateX(Math.PI / 2);
  solid(holder, "box", 0, (axis + foot) / 2, front, 116, axis - foot, 3, ink);
  disc(0, axis, front, 116, 3.6, ink);
  curved(holder, 0, axis + 62, front, 42, 24, 19, alloy);
  curved(holder, 0, axis - 36, front + 3, 53, 60, 6, alloy);
  disc(0, axis, front + 5, 83, 6, alloy);
  disc(0, axis, front + 9, 51, 4, rubber);
  disc(0, axis, front + 19, 39, 17, graphite);
  disc(0, axis, front + 30, 28, 9, ink);
  curved(holder, 0, 76, front + 8, 103, 38, 15, rubber);
  pin(holder, 0, 76, armFront - 14, 25, 64, 25, graphite).rotation.z =
    Math.PI / 2;
  for (const s of sides) {
    curved(holder, s * 24, 76, front + 23, 13, 28, 34, ink);
    disc(s * 41, 76, front + 17, 12, 5, alloy);
    curved(holder, s * 41, 76, front + 20, 8, 1.7, 2, ink);
  }
  curved(holder, 0, 143, armFront - 9, 32, 159, 18, ink);
  curved(holder, 0, 147, armFront - 1, 18, 104, 2, graphite);
  disc(112, 52, front + 2, 27, 6, ink);
  disc(112, 52, front + 5, 15, 2, red);
}

export function drawMeter(root, kind) {
  if (kind === "ph-meter") phMeter(root);
  else if (kind === "spectrophotometer") spectrophotometer(root);
  else return false;
  return true;
}
