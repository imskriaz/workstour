// Render models in isolation. The installed park has its own walk audits.
import * as T from "three";
import { objectKinds } from "../core/object-kinds.js";
import { placeObject, disposeObjectModels } from "../src/object-model.js";

export function inspect() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(280, 184);
  const canvas = document.createElement("canvas");
  canvas.width = 1152;
  canvas.height = 720;
  document.body.style.margin = "0";
  document.body.append(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff3da, 2.3);
  key.position.set(4, 7, 3);
  scene.add(key, new T.HemisphereLight(0xffffff, 0xe1e8fa, 2));
  const camera = new T.OrthographicCamera(
    -140 / 184,
    140 / 184,
    0.5,
    -0.5,
    0.01,
    10,
  );
  const kinds = objectKinds.all();

  function sheet(start, angle) {
    ctx.fillStyle = "#e9eeeb";
    ctx.fillRect(0, 0, 1152, 720);
    ctx.fillStyle = "#163640";
    ctx.font = "600 20px Arial";
    ctx.fillText("Works Tour    /    Object library", 20, 32);
    ctx.font = "14px Arial";
    ctx.fillText("Model study    ·    Individual scales", 910, 30);
    const checked = [];
    for (const [i, kind] of kinds.slice(start, start + 12).entries()) {
      const x = 12 + (i % 4) * 284,
        y = 50 + Math.floor(i / 4) * 222;
      const mesh = placeObject(scene, kind.id);
      const bounds = new T.Box3().setFromObject(mesh, true);
      const center = bounds.getCenter(new T.Vector3());
      mesh.position.sub(center);
      mesh.rotation.y = angle;
      const [w, h, d] = kind.size;
      camera.position
        .set(1.15, h < Math.max(w, d) * 0.2 ? 2.35 : 1, 2)
        .normalize()
        .multiplyScalar(3);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const view = bounds
        .translate(center.negate())
        .applyMatrix4(camera.matrixWorldInverse);
      const size = view.getSize(new T.Vector3());
      camera.zoom = 0.84 / Math.max((size.x * 184) / 280, size.y);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      ctx.clearRect(x, y, 280, 184);
      ctx.drawImage(renderer.domElement, x, y);
      const pixels = ctx.getImageData(x, y, 280, 184).data;
      let visible = 0;
      for (let p = 3; p < pixels.length; p += 4) if (pixels[p] > 128) visible++;
      if (visible < 80) throw Error("Empty model " + kind.id);
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, 280, 184);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#163640";
      ctx.font = "600 14px Arial";
      ctx.fillText(kind.name, x + 6, y + 205, 268);
      scene.remove(mesh);
      checked.push(kind.id);
    }
    return checked;
  }
  return {
    sheet,
    dispose() {
      disposeObjectModels();
      renderer.dispose();
    },
  };
}
