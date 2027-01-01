import * as T from "three";
export function skyForm({ parent }, { sample }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  const sky = c.createLinearGradient?.(0, 0, 0, 512) ?? { addColorStop() {} };
  for (const [at, color] of [
    [0, "#5787b2"],
    [0.35, "#a2c4da"],
    [0.48, "#e4e3d2"],
    [0.5, "#ced3c4"],
    [0.56, "#94a294"],
    [1, "#939a91"],
  ])
    sky.addColorStop(at, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, 1024, 512);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  if (sample) {
    const swatch = new T.Mesh(
      new T.SphereGeometry(10, 48, 32),
      new T.MeshBasicMaterial({ map: texture }),
    );
    swatch.userData.owned = true;
    parent.add(swatch);
  } else texture.mapping = T.EquirectangularReflectionMapping;
  return texture;
}
