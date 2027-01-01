// Draws a machine from its model (core/machine-models/). In a hall every
// machine of a kind is drawn at rest into the hall's batch. The one a visitor
// opens is built again as separate parts, which can move, clear and come
// apart where it stands.
import * as T from "three";
import { pose } from "../core/machine-models/shapes.js";
import { paint, unitGeometry } from "./render-kit.js";

const UP = new T.Vector3(0, 1, 0);
const frame = new T.Object3D(),
  whole = new T.Object3D(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  turned = new T.Euler();

// Where a piece stands in the machine's own frame.
function pieceMatrix(piece) {
  const [w, h, d] = piece.size;
  if (piece.from) {
    a.set(...piece.from);
    b.set(...piece.to).sub(a);
    const length = b.length();
    frame.position.copy(a).addScaledVector(b, 0.5);
    frame.quaternion.setFromUnitVectors(UP, b.divideScalar(length));
    frame.scale.set(w, length, d);
  } else {
    frame.position.set(...piece.at);
    frame.rotation.set(...(piece.turn ?? [0, 0, 0]));
    frame.scale.set(w, h, d);
  }
  frame.updateMatrix();
  return frame.matrix.clone();
}

// Spindle positions are translations of a local mechanism. Apply the
// mechanism pose first so no shaft orbits the centre of the whole bank.
function instances(piece, angle, put, about) {
  const { count = 1, step = 0, start = 0 } = piece.repeat ?? {};
  const matrix = pieceMatrix(piece.sample?.(angle) ?? piece);
  if (about)
    for (let axis = 0; axis < 3; axis++)
      matrix.elements[12 + axis] -= about[axis];
  const origin = matrix.elements[12] + start;
  for (let i = 0; i < count; i++) {
    matrix.elements[12] = origin + i * step;
    put(matrix, i);
  }
}
// The operator's side is +z, or +x for a machine that runs along the hall.
const yawOf = (item) => (item.along === "x" ? 0 : Math.PI / 2);

// Pieces at rest, once for each model: a hall may hold a hundred of them.
const rest = new WeakMap();
function atRest(model) {
  if (!rest.has(model)) {
    const pieces = [],
      packages = [],
      section = model.section;
    const place = (piece, dx) => {
      instances(piece, 0, (matrix) => {
        const at = matrix.clone();
        at.elements[12] += dx;
        const list =
          section && piece.surface === "textile" && piece.shape === "cyl"
            ? packages
            : pieces;
        list.push({ piece, matrix: at });
      });
    };
    for (const part of model.parts) {
      if (part.inside) continue;
      for (const piece of part.pieces) {
        if (section && !piece.overview) continue;
        const count = part.once ? 1 : (section?.count ?? 1);
        // Leave the removable bay independent. Behind it, a continuous
        // roller or beam needs only one pair of end faces.
        if (piece.continuous && count > 2) {
          place(piece, section.offset);
          const size = [...piece.size];
          size[piece.shape === "cyl" ? 1 : 0] *= count - 1;
          place(
            { ...piece, size },
            section.offset + (count * section.pitch) / 2,
          );
          continue;
        }
        for (let i = 0; i < count; i++)
          place(piece, section ? section.offset + i * section.pitch : 0);
      }
    }
    for (const piece of section?.ends ?? []) place(piece, 0);
    rest.set(model, { pieces, packages });
  }
  return rest.get(model);
}
// At hall scale only the wound surface is resolvable. Share one open
// shell across both banks and all machines in this batch. The inspection
// replaces these instances with the complete tubes and wound shoulders.
const shell = new T.CylinderGeometry(0.5, 0.5, 1, 5, 1, true);
const rows = new WeakMap();
function fillPackages(batch, packages, copies) {
  let mesh = rows.get(batch);
  if (!mesh || mesh.count === mesh.instanceMatrix.count) {
    mesh = new T.InstancedMesh(
      shell,
      paint("textile"),
      copies * packages.length,
    );
    mesh.count = 0;
    mesh.receiveShadow = true;
    mesh.userData.owners = [];
    batch.parent.add(mesh);
    rows.set(batch, mesh);
  }
  const tint = new T.Color(),
    at = new T.Matrix4();
  for (const { piece, matrix } of packages) {
    mesh.setMatrixAt(mesh.count, at.multiplyMatrices(whole.matrix, matrix));
    mesh.setColorAt(mesh.count++, tint.set(piece.tint));
    mesh.userData.owners.push(batch.owner);
  }
  if (mesh.count === mesh.instanceMatrix.count) mesh.computeBoundingSphere();
}

export function drawModel(batch, model, item, floor = 0, copies = 1) {
  whole.position.set(item.x, floor, item.z);
  whole.rotation.set(0, yawOf(item), 0);
  whole.updateMatrix();
  const { pieces, packages } = atRest(model);
  if (packages.length) fillPackages(batch, packages, copies);
  for (const { piece, matrix } of pieces)
    batch.place(
      model.section && piece.shape === "cyl" ? "cylLow" : piece.shape,
      whole.matrix.clone().multiply(matrix),
      piece.tint,
      piece.surface,
    );
}

const hoop = new T.TorusGeometry(0.5, 0.042, 5, 20).rotateX(Math.PI / 2);
function fraction(out, stage) {
  if (!stage) return out;
  const t = T.MathUtils.clamp((out - stage[0]) / (stage[1] - stage[0]), 0, 1);
  return t * t * (3 - 2 * t);
}

// Batch by finish and side within each named part. Only live batches
// upload instance transforms on a tick. A stopped view retains its pose.
function assemble(part, holder, about, own) {
  const bins = new Map(),
    colour = new T.Color(),
    updates = [],
    sides = [];
  for (const piece of part.pieces) {
    const side = part.apart?.[2] || part.exit ? (piece.side ?? 1) : 1;
    const key = [side, piece.shape, piece.surface].join("/");
    if (!bins.has(key)) bins.set(key, { side, pieces: [], count: 0 });
    const bin = bins.get(key);
    bin.pieces.push({ piece, offset: bin.count });
    bin.count += piece.repeat?.count ?? 1;
  }
  const materials = [];
  for (const { pieces, count, side } of bins.values()) {
    const { shape, surface } = pieces[0].piece;
    const geometry = shape === "hoop" ? hoop : unitGeometry(shape);
    const material = paint(surface).clone();
    own.add(material);
    materials.push(material);
    const mesh = new T.InstancedMesh(geometry, material, count);
    own.add(mesh);
    mesh.castShadow = mesh.receiveShadow = true;
    const live = pieces.filter(({ piece }) => piece.sample);
    function place(entries, angle, initial) {
      for (const { piece, offset } of entries)
        instances(
          piece,
          angle,
          (matrix, i) => {
            mesh.setMatrixAt(offset + i, matrix);
            if (initial) mesh.setColorAt(offset + i, colour.set(piece.tint));
          },
          about,
        );
    }
    place(pieces, 0, true);
    if (live.length) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      updates.push((angle) => {
        place(live, angle, false);
        mesh.instanceMatrix.needsUpdate = true;
        mesh.boundingSphere = mesh.boundingBox = null;
      });
    }
    holder.add(mesh);
    sides.push({ mesh, side });
  }
  return { materials, updates, sides };
}

// The machine as separate parts. `step(angle)` turns the main shaft.
export function buildModel(model, item, floor = 0, inHall = false) {
  const group = new T.Group(),
    own = new Set();
  group.name = "Opened machine";
  group.position.set(item.x, floor, item.z);
  group.rotation.y = yawOf(item);
  if (inHall && model.section) group.translateX(model.section.offset);
  const parts = model.parts.map((part) => {
    const holder = new T.Group(),
      about = part.motion?.about ?? [0, 0, 0];
    holder.name = part.name;
    group.add(holder);
    return { ...part, holder, about, ...assemble(part, holder, about, own) };
  });
  let angle = 0,
    out = 0;
  let previous = 0;
  function settle() {
    for (const {
      holder,
      about,
      motion,
      apart = [0, 0, 0],
      stage,
      exit,
      sides,
      updates,
      work,
    } of parts) {
      const { move, turn } = pose(motion, angle);
      const share = fraction(out, stage);
      holder.position.set(
        about[0] + move[0] + apart[0] * share,
        about[1] + move[1] + apart[1] * share,
        about[2] + move[2],
      );
      holder.rotation.copy(turned.set(...turn));
      if (work && model.section) holder.visible = out === 0;
      const shift =
        apart[2] * share + (exit ? exit[2] * fraction(out, exit) : 0);
      for (const { mesh, side } of sides) mesh.position.z = side * shift;
      if (angle !== previous) for (const update of updates) update(angle);
    }
    previous = angle;
  }
  settle();
  return {
    group,
    parts,
    step(by) {
      angle += by;
      settle();
    },
    // Where in its turn the main shaft stands, from 0 to 1.
    get turn() {
      return (angle / (2 * Math.PI)) % 1;
    },
    set turn(share) {
      angle = share * 2 * Math.PI;
      settle();
    },
    // From 0, together, to 1, every part lifted out.
    spread(share) {
      out = share;
      settle();
    },
    dispose() {
      group.removeFromParent();
      for (const resource of own) resource.dispose();
    },
  };
}
