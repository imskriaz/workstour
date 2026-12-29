import { createJuteGrading } from "./jute-grading.js";
import { createLineFloor } from "./line-floor.js";
import { DIVISIONS } from "../shared/campus.js";
import { openJuteRoof } from "./jute-building.js";
import * as T from "three";
import { Batch, sign, label, disposeGroup } from "./render-kit.js";
import { aabb } from "../shared/traversal.js";
import { initialState, advanceMachine } from "./safety.js";
import { processBoard, stationLayout } from "./process-board.js";
import { stationSpec, isSewingHead } from "../shared/station-forms.js";
import { fitWorkspaces } from "./workroom.js";
import { fibreForms } from "./equipment-fibre.js";
import { processForms } from "./equipment-process.js";
import { apparelForms } from "./equipment-apparel.js";
import { weavingForms } from "./equipment-weaving.js";
import { dyeForms } from "./equipment-dyeing.js";
import { specialtyForms } from "./equipment-specialty.js";
import { makeParts } from "./equipment-parts.js";
import { inspectionCard, stationHardware } from "./operator-hardware.js";
import { form } from "./stock.js";
import { buildCuttingForm, cuttingForms } from "./equipment-cutting.js";
import { cuttingHardware } from "./cutting-hardware.js";
import { initialCuttingState, stepCuttingState } from "./cutting-state.js";
import { cuttingAisles, cuttingFixtures } from "./cutting-room.js";

const navy = "#40545b",
  steel = "#b1bab6";
export const FORMS = {
  ...fibreForms,
  ...apparelForms,
  ...processForms,
  ...specialtyForms,
  ...weavingForms,
  ...dyeForms,
  ...Object.fromEntries(
    Object.keys(cuttingForms).map((kind) => [kind, buildCuttingForm]),
  ),
};

function simplifiedAssembly(high, low) {
  const matrix = new T.Matrix4(),
    size = new T.Vector3(),
    color = new T.Color();
  for (const mesh of high.children) {
    if (
      !mesh.isInstancedMesh ||
      mesh.instanceMatrix.usage === T.DynamicDrawUsage
    )
      continue;
    const indices = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      size.setFromMatrixScale(matrix);
      if (
        size.x * size.y * size.z > 0.027 ||
        Math.max(size.x, size.y, size.z) > 1.68
      )
        indices.push(i);
    }
    if (!indices.length) continue;
    const simplified = new T.InstancedMesh(
      mesh.geometry,
      mesh.material,
      indices.length,
    );
    for (const [index, i] of indices.entries()) {
      mesh.getMatrixAt(i, matrix);
      mesh.getColorAt(i, color);
      simplified.setMatrixAt(index, matrix);
      simplified.setColorAt(index, color);
    }
    low.add(simplified);
  }
}

function batchSewingRows(parent, units) {
  if (units.filter((unit) => isSewingHead(unit.spec.key)).length < 20) return;
  const bins = new Map(),
    local = new T.Matrix4(),
    transform = new T.Matrix4(),
    tint = new T.Color();
  for (const unit of units) {
    unit.group.updateMatrix();
    // Keep static housings in spatial batches. Needles and other moving
    // assemblies retain their own LOD and deterministic machine state.
    for (const host of [unit.high, unit.group])
      for (const mesh of [...host.children]) {
        if (
          !mesh.isInstancedMesh ||
          mesh.instanceMatrix.usage === T.DynamicDrawUsage
        )
          continue;
        mesh.updateMatrix();
        transform.multiplyMatrices(unit.group.matrix, mesh.matrix);
        const key = [
          unit.x < 0 ? 0 : 1,
          Math.floor(unit.z / 8),
          mesh.geometry.uuid,
          mesh.material.uuid,
        ].join("/");
        if (!bins.has(key))
          bins.set(key, {
            geometry: mesh.geometry,
            material: mesh.material,
            items: [],
          });
        const bin = bins.get(key);
        for (let index = 0; index < mesh.count; index++) {
          mesh.getMatrixAt(index, local);
          mesh.getColorAt(index, tint);
          bin.items.push({
            matrix: new T.Matrix4().multiplyMatrices(transform, local),
            color: tint.clone(),
          });
        }
        mesh.removeFromParent();
        mesh.dispose();
      }
    for (const mesh of [...unit.lod.levels[1].object.children]) {
      if (mesh.isInstancedMesh) {
        mesh.removeFromParent();
        mesh.dispose();
      }
    }
  }
  for (const { geometry, material, items } of bins.values()) {
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(({ matrix, color }, index) => {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

// Loose contact shadows keep feet, rails and skids legible in diffuse high-bay light.
function floorContact(stations, parent) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"),
    pixels = ctx.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const u = Math.abs((x + 0.5) / 32 - 1),
        v = Math.abs((y + 0.5) / 32 - 1);
      const distance = (u ** 5 + v ** 5) ** 0.2;
      const fade = 1 - T.MathUtils.smoothstep(distance, 0.48, 1);
      const i = (y * 64 + x) * 4;
      pixels.data.set([39, 43, 38, Math.round(63 * fade)], i);
    }
  ctx.putImageData(pixels, 0, 0);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new T.InstancedMesh(geometry, mat, stations.length),
    pose = new T.Object3D();
  stations.forEach(({ footprint: b }, i) => {
    pose.position.set((b.x0 + b.x1) / 2, 0.038, (b.z0 + b.z1) / 2);
    pose.scale.set((b.x1 - b.x0) * 1.12 + 0.36, 1, (b.z1 - b.z0) * 1.12 + 0.3);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
  });
  mesh.userData.owned = true;
  mesh.raycast = () => {};
  parent.add(mesh);
}

// Fixed production services follow the installed rows. The reference sewing
// halls use continuous task lighting and a rear utility busbar so operators
// can reach power, compressed air and material trays without crossing the
// marked centre aisle. These are shared overhead runs, rather than decorative
// panels attached to every machine.
function productionFitout(batch, floor, units, cutaway) {
  const sewing = units.filter(
    (u) => floor.group === 7 && isSewingHead(u.spec.key),
  );
  const rows = new Map();
  for (const u of sewing) {
    const z = Math.round(u.group.position.z * 10) / 10;
    const row = rows.get(z) || [];
    row.push(u.group.position.x);
    rows.set(z, row);
  }
  for (const [z, xs] of cutaway ? [] : rows) {
    const lo = Math.max(-20.4, Math.min(...xs) - 1.0),
      hi = Math.min(20.4, Math.max(...xs) + 1.0);
    batch.beam(
      [lo, 3.18, z - 0.46],
      [hi, 3.18, z - 0.46],
      0.045,
      "#53686b",
      "metal",
    );
    for (let x = Math.ceil(lo / 3.2) * 3.2; x < hi; x += 3.2) {
      batch.beam(
        [x, 3.18, z - 0.46],
        [x, 2.93, z - 0.46],
        0.018,
        "#718181",
        "metal",
      );
      batch.box(x, 2.88, z - 0.46, 1.85, 0.055, 0.13, "#eee7c8", "enamel");
      batch.box(x, 2.84, z - 0.46, 1.55, 0.018, 0.04, "#fff8d8");
    }
    // A shallow rear cable/air rail is kept above head height and follows the
    // line, matching the practical service spine visible in garment halls.
    batch.beam(
      [lo, 2.42, z - 0.34],
      [hi, 2.42, z - 0.34],
      0.032,
      "#688080",
      "metal",
    );
    for (const x of xs)
      batch.beam(
        [x + 0.22, 2.42, z - 0.34],
        [x + 0.22, 1.78, z - 0.34],
        0.014,
        "#879690",
        "metal",
      );
  }
  for (const [index, unit] of sewing.entries()) {
    // Work bins stay within the existing table footprint, clear of knees and
    // the treadle. Full movable trolleys live in the reserved handling bay.
    const x = unit.x + 0.39,
      z = unit.z - 0.04,
      green = "#476c5b";
    batch.box(x, 0.18, z, 0.28, 0.035, 0.32, green);
    for (const side of [-1, 1]) {
      batch.box(x + side * 0.14, 0.32, z, 0.018, 0.27, 0.32, green);
      batch.box(x, 0.32, z + side * 0.15, 0.28, 0.27, 0.018, green);
    }
    for (let layer = 0; layer < 3; layer++)
      batch.add(
        "rounded",
        x,
        0.26 + layer * 0.025,
        z,
        0.22,
        0.025,
        0.25,
        ["#4c6275", "#8c4a44", "#7d8d77"][index % 3],
        "textile",
      );
  }
  if (cutaway) return;
  // Process-specific service headers keep wet and dusty spaces legible. The
  // runs are high enough to preserve machine maintenance and escape routes.
  if ([20, 21, 22, 23, 24, 25, 43, 44, 45, 62, 63].includes(floor.template)) {
    for (const z of [-9, -3, 3, 9]) {
      batch.beam([-20.1, 4.16, z], [20.1, 4.16, z], 0.055, "#7a8b88", "metal");
      for (const x of [-16, -8, 0, 8, 16])
        batch.beam([x, 4.16, z], [x, 3.72, z], 0.018, "#9aa49a", "metal");
    }
  }
  if ([1, 2, 3, 4, 7, 8, 9].includes(floor.template)) {
    for (const x of [-18, -9, 0, 9, 18]) {
      batch.beam([x, 4.36, -11.8], [x, 4.36, 11.5], 0.065, "#667977", "metal");
      batch.beam([x, 4.31, -11.8], [x, 4.31, 11.5], 0.018, "#9ba7a0", "metal");
    }
  }
}
function* buildStations(f, { saved, onSound, isCurrent, cutaway = false }) {
  if (f.programme === "line") return createLineFloor(f, { cutaway });
  const fit = f.fitOut,
    grp = new T.Group(),
    b = new Batch(grp),
    targets = [],
    boxes = [],
    units = [];
  b.box(0, 0.018, 0, 43.7, 0.035, 25.68, "#aab7af", "concrete");
  // Inner faces enclose this independently streamed storey. The opening shares
  // the exterior door leaf and its exit hardware.
  const lining = [5, 8, 10].includes(f.division) ? "#d4d8cd" : "#deddd2";
  const division = DIVISIONS[f.division - 1],
    openRoof = f.id === division.last && openJuteRoof(division);
  const liningHeight = cutaway ? 0.85 : 5.16;
  if (!openRoof && !cutaway)
    b.box(0, 5.2, 0, 44, 0.12, 26, "#ced1c8", "concrete");
  b.box(
    0,
    liningHeight / 2,
    -12.85,
    44,
    liningHeight,
    0.12,
    lining,
    "concrete",
  );
  for (const xx of [-21.83, 21.83]) {
    b.box(xx, liningHeight / 2, 0, 0.12, liningHeight, 26, lining, "concrete");
    if (cutaway) continue;
    const face = xx - Math.sign(xx) * 0.09;
    for (const z of [-9, -3, 3, 9]) {
      b.box(face, 3.32, z, 0.045, 1.22, 5.12, "#b9cbd0", "enamel");
      for (const shift of [-2.55, -0.86, 0.86, 2.55])
        b.box(
          face - Math.sign(xx) * 0.03,
          3.32,
          z + shift,
          0.053,
          1.3,
          0.035,
          "#637d80",
          "metal",
        );
      b.box(face, 2.68, z, 0.17, 0.077, 5.19, "#b1babb", "metal");
    }
  }
  for (const xx of [-11.85, 11.85])
    b.box(
      xx,
      liningHeight / 2,
      12.845,
      20.3,
      liningHeight,
      0.1,
      lining,
      "concrete",
    );
  if (!cutaway) b.box(0, 4.61, 12.845, 3.4, 1.19, 0.1, lining, "concrete");
  if (fit) cuttingAisles(b, fit);
  else {
    for (const x of [-2.16, 2.16])
      b.box(x, 0.041, 0, 0.12, 0.017, 25.2, "#e7c16b");
    for (const z of [-8, -3, 2, 7, 10]) {
      for (const side of [-1, 1])
        b.box(
          side * 0.23,
          0.057,
          z,
          0.085,
          0.016,
          0.76,
          "#f4edce",
          "enamel",
          0,
          -side * 0.67,
          0,
        );
    }
  }
  for (const z of cutaway ? [] : [-9, -3, 3, 9]) {
    if (!openRoof) b.box(0, 4.91, z, 43.7, 0.26, 0.24, navy, "metal");
    for (const x of [-15, -5, 5, 15]) {
      b.box(x, 4.6, z, 2.26, 0.16, 0.65, "#546c73", "metal");
      b.box(x, 4.49, z, 2.1, 0.06, 0.55, "#f7f0c8");
    }
  }
  for (const x of cutaway ? [] : [-20, -19.47])
    b.beam([x, 4.16, -12.8], [x, 4.16, 12.8], 0.27, steel);
  if (f.programme === "jute-grading") {
    b.flush();
    return createJuteGrading(grp, f, { saved, onSound });
  }
  function buildUnit(source) {
    const spec = stationSpec(f, source),
      builder = FORMS[spec.variant ?? spec.key];
    if (!builder)
      throw Error("Unmodelled equipment " + f.code + " / " + spec.title);
    const high = new T.Group();
    grp.add(high);
    const parts = makeParts(high, spec, f);
    const [build, ...args] = Array.isArray(builder) ? builder : [builder];
    build(parts, args);
    return { spec, high, bounds: parts.bounds, updateParts: parts.finish() };
  }
  const primaries = [];
  for (let source = 0; source < f.equipment.length; source++) {
    if (isCurrent && !isCurrent()) {
      disposeGroup(grp);
      return null;
    }
    primaries.push(buildUnit(source));
    yield;
  }
  const layout = stationLayout(
      f,
      primaries.map((u) => u.bounds),
    ),
    book = processBoard(f, layout),
    boardX = fit?.board.x ?? 3.92,
    boardZ = fit?.board.z ?? 9.74,
    faceZ = boardZ + (fit ? -0.14 : 0.11),
    board = sign(grp, boardX, 1.62, faceZ, 3.4, 2.1, book.draw, {
      width: 960,
      ry: fit ? Math.PI : 0,
    });
  let readingBoard = false;
  board.userData.prompt = "Read the process board";
  if (fit) {
    board.userData.floorStand = fit.board.stand;
    // Leave room above the oblique board for the visitor controls.
    board.userData.margin = 1.95;
  }
  board.userData.use = () => {
    if (readingBoard) {
      book.next();
      board.userData.redraw();
    }
    readingBoard = true;
    onSound("click", boardX, 1.62, faceZ);
    return { framing: board };
  };
  board.userData.dismiss = () => {
    readingBoard = false;
  };
  targets.push(board);
  b.box(boardX, 1.32, fit ? boardZ : 9.71, 3.53, 2.83, 0.2, navy);
  boxes.push(
    aabb(
      boardX,
      1.35,
      boardZ,
      fit?.board.width ?? 3.54,
      2.88,
      fit?.board.depth ?? 0.25,
    ),
  );
  const card = inspectionCard(grp);
  targets.push(card.page);
  const fitStates = fit
    ? new Map(
        fit.stations.map(({ key, variant }) => [
          key,
          { ...initialCuttingState(variant), ...saved?.byKey?.[key] },
        ]),
      )
    : null;
  for (const [i, position] of layout.entries()) {
    if (isCurrent && !isCurrent()) {
      disposeGroup(grp);
      return null;
    }
    const { id, source, x, z, repeat } = position;
    const { spec, high, bounds, updateParts } = repeat
      ? buildUnit(source)
      : primaries[source];
    const footDriven = isSewingHead(spec.key);
    const dialWasher = f.template === 43 && i === 1;
    const station = spec.fit,
      restored = saved?.states?.[i];
    const state = station
      ? fitStates.get(spec.fitKey)
      : {
          ...initialState(),
          poweredCycle: !footDriven && !dialWasher,
          power: true,
          stitches: [3, 3, 3, 3],
          segment: 0,
          pattern: "plain",
          countView: false,
          seamTime: 0,
          program: 0,
          braked: true,
          parked: false,
          sample: false,
          ...restored,
        };
    if (!station && !restored) {
      state.running =
        (spec.type === "powered" && !footDriven && !dialWasher) ||
        (spec.type === "observe" &&
          [
            "overhead",
            "rail",
            "clarifier",
            "basin",
            "generator",
            "chiller",
            "pump",
          ].includes(spec.key));
      state.feedback = footDriven
        ? "Pedal ready"
        : dialWasher
          ? "Select program"
          : spec.type === "sample"
            ? "Specimen ready"
            : spec.type === "handling"
              ? "Caster brake set"
              : spec.type === "observe"
                ? "Inspection point"
                : state.feedback;
    }
    const group = new T.Group(),
      low = new T.Group(),
      lod = new T.LOD();
    const y = station?.y ?? 0;
    group.position.set(x, y, z);
    grp.add(group);
    updateParts(state.phase + state.count, state);
    lod.addLevel(high, 0);
    // Portable knives need their small blades and guards at every view distance.
    if (!station) {
      simplifiedAssembly(high, low);
      lod.addLevel(low, 22, 0.08);
    }
    group.add(lod);
    const item = { id, f, spec, state, x, y, z, repeat, source };
    const hw = station
      ? cuttingHardware(item, group, card, targets, onSound, fitStates)
      : stationHardware(item, group, bounds, card, targets, onSound);
    const { width, height, depth } = bounds;
    const movable = !station && spec.type === "handling";
    const footprint = aabb(
      x + (bounds.x || 0) + (movable ? 0.24 : 0),
      y + height / 2,
      z + (bounds.z || 0),
      width + (movable ? 0.48 : 0),
      height,
      depth,
    );
    const stationBoxes = [footprint];
    for (const [cx, cy, cz, cw, ch, cd] of bounds.extraColliders || []) {
      const part = aabb(x + cx, y + cy, z + cz, cw, ch, cd);
      if (footDriven) part.staffSeat = true;
      stationBoxes.push(part);
    }
    boxes.push(...stationBoxes);
    units.push({
      ...item,
      ...hw,
      footprint,
      stationBoxes,
      high,
      lod,
      group,
      updateParts,
      ...(station
        ? {
            visual: {
              phase: state.phase,
              open: state.open,
              layReady: state.layReady,
            },
          }
        : {}),
      rate: (state.rate = bounds.rate ?? 0.22 + (i % 5) * 0.07),
    });
    yield;
  }
  if (isCurrent && !isCurrent()) {
    disposeGroup(grp);
    return null;
  }
  floorContact(
    units.filter((unit) => !unit.spec.fit?.support),
    grp,
  );
  batchSewingRows(grp, units);
  productionFitout(b, f, units, cutaway);
  // Reserve pallet bays leave the centre aisle free. The form of stored stock changes with the floor.
  if (
    !fit &&
    [
      "store",
      "fibre",
      "spinning",
      "knit",
      "loom",
      "pack",
      "recycle",
      "cut",
    ].includes(f.family)
  ) {
    for (const xx of [-12, 12]) {
      b.box(xx, 0.14, -11.8, 7.1, 0.25, 1.68, "#947b5b", "textile");
      for (let j = 0; j < 5; j++)
        form(b, f.materialIn, xx - 2.74 + j * 1.37, 0.27, -11.8, 1.08);
      boxes.push(aabb(xx, 0.67, -11.8, 7.12, 1.32, 1.73));
    }
  }
  if (!fit)
    sign(
      grp,
      0,
      2.5,
      -12.82,
      7.6,
      1.07,
      label(
        `${f.code}  /  ${f.family === "lab" ? "Specimen release" : "Material release"}`,
        f.output,
      ),
      { width: 520 },
    );

  // Feed and release bays depict stock once per production area. Measuring labs
  // and service rooms keep specimens and indicators on their own instrument benches.
  if (!fit && (f.group <= 9 || f.template === 64))
    for (const [side, key] of [
      [-1, f.materialIn],
      [1, f.materialOut],
    ]) {
      const x = side * 3.8,
        z = side < 0 ? 7.95 : -10.78;
      b.box(x, 0.094, z, 1.53, 0.16, 1.43, "#9a866c", "textile");
      for (const dz of [-0.48, 0, 0.48])
        b.box(x, 0.17, z + dz, 1.54, 0.046, 0.23, "#bba485", "textile");
      form(b, key, x, 0.2, z, 1);
      boxes.push(aabb(x, 0.54, z, 1.56, 1.06, 1.43));
      sign(
        grp,
        x,
        0.38,
        z + 0.74,
        1.3,
        0.25,
        label(
          side < 0 ? "Received" : "Released",
          side < 0 ? f.input : f.output,
          "#445d5c",
        ),
        { width: 300 },
      );
    }
  if (fit) cuttingFixtures(b, grp, f, boxes);
  const stepWorkspaces = fit
    ? null
    : fitWorkspaces(grp, f, boxes, targets, onSound);
  b.flush();
  let ticker = 0;
  function step(dt) {
    ticker += dt;
    stepWorkspaces?.(dt);
    const refresh = ticker >= 0.7;
    if (refresh) ticker = 0;
    for (const u of units) {
      if (u.spec.fit) {
        const { state, visual } = u;
        stepCuttingState(state, dt);
        if (grp.visible) {
          if (
            visual.phase !== state.phase ||
            visual.open !== state.open ||
            visual.layReady !== state.layReady
          ) {
            u.updateParts(state.phase, state);
            Object.assign(visual, {
              phase: state.phase,
              open: state.open,
              layReady: state.layReady,
            });
          }
          if (refresh) u.refresh();
        }
        continue;
      }
      u.motion(dt);
      if (u.state.poweredCycle) advanceMachine(u.state, dt, u.rate);
      else if (u.state.running) u.state.phase = (u.state.phase + dt * 2) % 1;
      if (grp.visible && u.high.visible) {
        if (u.state.running || u.spec.type === "sample")
          u.updateParts(u.state.count + u.state.phase, u.state);
        if (refresh) u.refresh();
      }
    }
  }
  return {
    group: grp,
    boxes,
    targets,
    step,
    stations: units,
    states: units.map((u) => u.state),
    snapshot: () => ({
      states: units.map((u) => ({ ...u.state })),
      ...(fit ? { keys: units.map((u) => u.spec.fitKey) } : {}),
    }),
    dispose: () => disposeGroup(grp),
  };
}
export async function createInterior(f, options) {
  const build = buildStations(f, options);
  for (;;) {
    const start = performance.now();
    let part;
    do {
      part = build.next();
      if (part.done) return part.value;
    } while (performance.now() - start < 4);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
