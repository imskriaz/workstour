import * as T from "three";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { TRUCK } from "../shared/traffic.js";
import { deliveryTruck } from "./outdoor-truck.js";
export function truckForm({ parent }, { atlas, variant = 0, sample }) {
  return atlas
    ? distantTraffic(parent)
    : deliveryTruck(parent, variant, { sample });
}
function distantTraffic(root) {
  const count = (PUBLIC_CAMPUSES.length + 1) * TRUCK.count;
  function bodies(palette) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ roughness: 0.75 }),
      count,
    );
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.userData.owned = true;
    mesh.frustumCulled = false;
    const color = new T.Color();
    for (let i = 0; i < count; i++)
      mesh.setColorAt(i, color.set(palette[i % TRUCK.count]));
    root.add(mesh);
    return mesh;
  }
  const cab = bodies(["#477178", "#a59057", "#87968a"]);
  const cargo = bodies(["#8b6250", "#aeb2a4", "#597068"]);
  const pose = new T.Object3D();
  return (plots, live, dt) => {
    let n = 0;
    for (const plot of plots.values()) {
      const { origin } = plot.site;
      for (const drive of plot.fleet) {
        drive.step(dt);
        const { x, z, heading } = drive.pose;
        pose.rotation.y = heading;
        for (const [mesh, width, height, length, offset] of [
          [cab, TRUCK.width * 0.8, TRUCK.height * 0.8, 2, -1.58],
          [cargo, TRUCK.width * 0.8, TRUCK.height, TRUCK.length - 2, 1.03],
        ]) {
          pose.position.set(
            origin.x + x + Math.sin(heading) * offset,
            height / 2,
            origin.z + z + Math.cos(heading) * offset,
          );
          if (live.has(plot)) pose.scale.setScalar(0);
          else pose.scale.set(width, height, length);
          pose.updateMatrix();
          mesh.setMatrixAt(n, pose.matrix);
        }
        n++;
      }
    }
    cab.count = cargo.count = n;
    cab.instanceMatrix.needsUpdate = cargo.instanceMatrix.needsUpdate = true;
  };
}
