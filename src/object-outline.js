// The gold frame round what the mouse rests on. It is measured in the
// thing's own directions and rides along with it, so a frame round the
// screen of a turning car is the size of the screen.
import * as T from "three";

const COLOUR = 0xffd97a;

export function objectOutline(anchor) {
  anchor.updateWorldMatrix(true, true);
  const box = new T.Box3(),
    part = new T.Box3(),
    toAnchor = new T.Matrix4(),
    inverse = anchor.matrixWorld.clone().invert();
  anchor.traverse((mesh) => {
    if (!mesh.geometry) return;
    // An instanced mesh knows the box of all its copies.
    if (mesh.isInstancedMesh) {
      mesh.computeBoundingBox();
      part.copy(mesh.boundingBox);
    } else {
      mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox();
      part.copy(mesh.geometry.boundingBox);
    }
    box.union(
      part.applyMatrix4(toAnchor.multiplyMatrices(inverse, mesh.matrixWorld)),
    );
  });
  const size = box.getSize(new T.Vector3()),
    solid = new T.BoxGeometry(size.x, size.y, size.z),
    middle = box.getCenter(new T.Vector3());
  solid.translate(middle.x, middle.y, middle.z);
  const frame = new T.LineSegments(
    new T.EdgesGeometry(solid),
    new T.LineBasicMaterial({ color: COLOUR, toneMapped: false }),
  );
  solid.dispose();
  frame.name = "Hover outline";
  frame.raycast = () => {};
  frame.matrixAutoUpdate = false;
  return Object.assign(frame, {
    // After the thing has moved.
    follow() {
      anchor.updateWorldMatrix(true, false);
      frame.matrix.copy(anchor.matrixWorld);
      frame.matrixWorldNeedsUpdate = true;
    },
  });
}
