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
// The operator's side is +z, or +x for a machine that runs along the hall.
const yawOf = (item) => (item.along === "x" ? 0 : Math.PI / 2);

// Pieces at rest, once for each model: a hall may hold a hundred of them.
const rest = new WeakMap();
function atRest(model) {
  if (!rest.has(model))
    rest.set(
      model,
      model.parts
        .filter((part) => !part.inside)
        .flatMap((part) =>
          part.pieces.map((piece) => ({
            piece,
            matrix: pieceMatrix(piece),
          })),
        ),
    );
  return rest.get(model);
}
export function drawModel(batch, model, item, floor = 0) {
  whole.position.set(item.x, floor, item.z);
  whole.rotation.set(0, yawOf(item), 0);
  whole.updateMatrix();
  for (const { piece, matrix } of atRest(model))
    batch.place(
      piece.shape,
      whole.matrix.clone().multiply(matrix),
      piece.tint,
      piece.surface,
    );
}

// The machine as separate parts. `step(angle)` turns the main shaft.
export function buildModel(model, item, floor = 0) {
  const group = new T.Group(),
    own = new Set();
  group.name = "Opened machine";
  group.position.set(item.x, floor, item.z);
  group.rotation.y = yawOf(item);
  const parts = model.parts.map((part) => {
    const holder = new T.Group(),
      about = part.motion?.about ?? [0, 0, 0],
      materials = new Map();
    holder.name = part.name;
    for (const piece of part.pieces) {
      const key = piece.surface + piece.tint;
      if (!materials.has(key)) {
        // Its own copy, so that one part alone can be lit or made clear.
        const material = paint(piece.surface).clone();
        material.color.set(piece.tint);
        materials.set(key, material);
        own.add(material);
      }
      const mesh = new T.Mesh(unitGeometry(piece.shape), materials.get(key));
      mesh.matrixAutoUpdate = false;
      mesh.matrix
        .makeTranslation(-about[0], -about[1], -about[2])
        .multiply(pieceMatrix(piece));
      mesh.castShadow = mesh.receiveShadow = true;
      holder.add(mesh);
    }
    holder.position.set(...about);
    group.add(holder);
    return { ...part, holder, about, materials: [...materials.values()] };
  });
  let angle = 0,
    out = 0;
  function settle() {
    for (const { holder, about, motion, apart = [0, 0, 0] } of parts) {
      const { move, turn } = pose(motion, angle);
      holder.position.set(
        about[0] + move[0] + apart[0] * out,
        about[1] + move[1] + apart[1] * out,
        about[2] + move[2] + apart[2] * out,
      );
      holder.rotation.copy(turned.set(...turn));
    }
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
      for (const material of own) material.dispose();
    },
  };
}
