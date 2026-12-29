import * as T from "three";
import { stairY } from "../shared/traversal.js"; // Selected route is repeated as flush enamel lane lights; never draw a vertical stripe through a lift shaft.
export function guidance(scene, site) {
  const geo = new T.BoxGeometry(0.18, 0.022, 0.58),
    mat = new T.MeshBasicMaterial({ color: "#f4c667", toneMapped: false }),
    m = new T.InstancedMesh(geo, mat, 320),
    o = new T.Object3D();
  m.count = 0;
  m.layers.enable(1);
  m.frustumCulled = false;
  scene.add(m);
  return {
    update(path) {
      let index = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          dx = b.x - a.x,
          dz = b.z - a.z,
          flat = Math.hypot(dx, dz);
        if (flat < 0.7) continue;
        const pieces = Math.max(1, Math.floor(flat / 2.5));
        for (let j = 0; j < pieces && index < 320; j++) {
          const t = (j + 0.5) / pieces,
            x = a.x + dx * t,
            z = a.z + dz * t;
          let y = a.y + (b.y - a.y) * t;
          const d = site.walk.buildingAt(x, z);
          if (
            d &&
            Math.abs(b.y - a.y) > 1 &&
            Math.abs(x - d.x + 12) <= 6 &&
            z - d.z > 19 &&
            z - d.z < 23.8
          )
            y = Math.min(a.y, b.y) + stairY(x - d.x);
          o.position.set(x, y + 0.091, z);
          o.rotation.set(0, Math.atan2(dx, dz), 0);
          o.updateMatrix();
          m.setMatrixAt(index++, o.matrix);
        }
      }
      m.count = index;
      m.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      m.removeFromParent();
      m.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
