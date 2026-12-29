import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from "three";

// Design finish. Grain follows the stock along the seat, slats and uprights.
const side = 256;
let pixels;
function veneer() {
  const data = new Uint8Array(side * side * 4);
  let seed = 714;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const bend =
        Math.sin(x * 0.031 + y * 0.037) + 0.42 * Math.sin(x * 0.063 + y * 0.11);
      const growth = y + 2.6 * bend + 6 * Math.sin(x * 0.012 + y * 0.043);
      const ring = (1 + Math.cos(growth * 0.85 + Math.sin(growth * 0.35))) / 2;
      const tone = Math.round(
        230 +
          9 * Math.sin(growth * 0.21) -
          28 * ring ** 5 +
          6 * Math.sin(growth * 2.8) +
          (seed >>> 29),
      );
      const i = 4 * (y * side + x);
      data[i] = tone;
      data[i + 1] = tone - 5;
      data[i + 2] = tone - 12;
      data[i + 3] = 255;
    }
  return data;
}

// Each post owns its GPU textures. Only immutable pixel data crosses visits.
export function postFinish() {
  const maps = new Map();
  return (mesh, steel) => {
    const { material, scale } = mesh;
    material.roughness = steel ? 0.38 : 0.46;
    material.metalness = steel ? 0.24 : 0;
    if (steel) return;
    const upright = scale.y > scale.x && scale.y > scale.z;
    if (!maps.has(upright)) {
      const map = new DataTexture((pixels ??= veneer()), side, side);
      map.colorSpace = SRGBColorSpace;
      map.generateMipmaps = true;
      map.minFilter = LinearMipmapLinearFilter;
      map.magFilter = LinearFilter;
      map.anisotropy = 4;
      if (upright) {
        map.center.set(0.5, 0.5);
        map.rotation = Math.PI / 2;
      }
      map.needsUpdate = true;
      maps.set(upright, { map, users: 0 });
    }
    const entry = maps.get(upright);
    entry.users++;
    material.map = entry.map;
    function release() {
      material.removeEventListener("dispose", release);
      if (--entry.users === 0) {
        entry.map.dispose();
        maps.delete(upright);
      }
    }
    material.addEventListener("dispose", release);
  };
}
