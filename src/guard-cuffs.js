import { BufferAttribute, BufferGeometry, Vector3 } from "three";

// The visitor GLB has a separate cut edge on the hand and inside the
// sleeve hem. The detail levels simplify those two edges independently.
const wristSearchRadius = 0.065;
const weldPrecision = 1e5;

function wristLoop(geometry, wrist) {
  const position = geometry.attributes.position;
  const point = new Vector3(),
    keys = new Map(),
    edges = new Map();
  function key(vertex) {
    if (!keys.has(vertex)) {
      point.fromBufferAttribute(position, vertex);
      keys.set(
        vertex,
        point.distanceToSquared(wrist) < wristSearchRadius ** 2
          ? point
              .toArray()
              .map((value) => Math.round(value * weldPrecision))
              .join(",")
          : null,
      );
    }
    return keys.get(vertex);
  }
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) {
    for (let corner = 0; corner < 3; corner++) {
      const start = index[i + corner],
        end = index[i + ((corner + 1) % 3)];
      const a = key(start),
        b = key(end);
      if (!a || !b || a === b) continue;
      const edge = a < b ? a + "/" + b : b + "/" + a;
      if (edges.has(edge)) edges.delete(edge);
      else edges.set(edge, { a, b, start });
    }
  }
  const outgoing = new Map([...edges.values()].map((edge) => [edge.a, edge]));
  const first = outgoing.keys().next().value,
    loop = [];
  let next = first;
  while (outgoing.has(next)) {
    const edge = outgoing.get(next);
    loop.push(edge.start);
    outgoing.delete(next);
    next = edge.b;
  }
  return next === first && outgoing.size === 0 && loop.length >= 3 ? loop : [];
}

function bindJoint(mesh, name) {
  const index = mesh.skeleton.bones.findIndex((bone) => bone.name === name);
  return new Vector3()
    .setFromMatrixPosition(mesh.skeleton.boneInverses[index].clone().invert())
    .applyMatrix4(mesh.bindMatrix.clone().invert());
}

function wristRays(loop, position, axis) {
  const rays = loop.map((index) =>
    new Vector3().fromBufferAttribute(position, index),
  );
  const center = new Vector3();
  for (const ray of rays) center.addScaledVector(ray, 1 / rays.length);
  for (const ray of rays) {
    ray.sub(center);
    ray.addScaledVector(axis, -ray.dot(axis)).normalize();
  }
  return rays;
}

function joinLoops(skin, sleeve, axis, attributes, triangles) {
  const { position, uv, normal } = attributes;
  const handRays = wristRays(skin, position, axis),
    cuffRays = wristRays(sleeve, position, axis);
  let handStart = 0,
    cuffStart = 0,
    alignment = -Infinity;
  for (const [cuff, cuffRay] of cuffRays.entries()) {
    let closest = 0,
      closestAlignment = -Infinity;
    for (const [hand, handRay] of handRays.entries()) {
      const match = cuffRay.dot(handRay);
      if (match > closestAlignment) {
        closest = hand;
        closestAlignment = match;
      }
    }
    const from = skin[closest],
      to = sleeve[cuff];
    uv.setXY(to, uv.getX(from), uv.getY(from));
    normal.setXYZ(to, normal.getX(from), normal.getY(from), normal.getZ(from));
    if (closestAlignment > alignment) {
      handStart = closest;
      cuffStart = cuff;
      alignment = closestAlignment;
    }
  }

  // Walk both rings in the same direction, adding the triangle whose
  // new edge is closer to radial. Each source edge gets one new neighbour.
  let handSteps = 0,
    cuffSteps = 0;
  while (handSteps < skin.length || cuffSteps < sleeve.length) {
    const h = (handStart + handSteps) % skin.length;
    const c = (cuffStart + cuffSteps) % sleeve.length;
    const nextHand = (h + 1) % skin.length,
      nextCuff = (c + 1) % sleeve.length;
    if (
      cuffSteps === sleeve.length ||
      (handSteps < skin.length &&
        handRays[nextHand].dot(cuffRays[c]) >
          handRays[h].dot(cuffRays[nextCuff]))
    ) {
      triangles.push(skin[nextHand], skin[h], sleeve[c]);
      handSteps++;
    } else {
      triangles.push(skin[h], sleeve[c], sleeve[nextCuff]);
      cuffSteps++;
    }
  }
}

export function fitGuardCuffs(mesh, skin, shirt) {
  const attributes = {
    ...skin.attributes,
    normal: skin.attributes.normal.clone(),
    uv: skin.attributes.uv.clone(),
  };
  const triangles = [];
  for (const side of ["Left", "Right"]) {
    const wrist = bindJoint(mesh, side + "Hand");
    const axis = wrist
      .clone()
      .sub(bindJoint(mesh, side + "ForeArm"))
      .normalize();
    const hand = wristLoop(skin, wrist),
      cuff = wristLoop(shirt, wrist);
    if (!hand.length || !cuff.length) return skin;
    joinLoops(hand, cuff.reverse(), axis, attributes, triangles);
  }
  const fitted = new BufferGeometry();
  for (const [name, attribute] of Object.entries(attributes))
    fitted.setAttribute(name, attribute);
  const index = new skin.index.array.constructor(
    skin.index.count + triangles.length,
  );
  index.set(skin.index.array);
  index.set(triangles, skin.index.count);
  fitted.setIndex(new BufferAttribute(index, 1));
  return fitted;
}
