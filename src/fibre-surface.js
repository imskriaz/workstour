import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Cotton flocks compact into broad horizontal layers. Wavering, narrow strands
// cross the shadows between tufts. Both levels survive a change in camera distance.
export function fibreMaterial() {
  const size = 256,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    pixels = ctx.createImageData(size, size);
  let seed = 110243;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const levels = [4, 12, 32].map((n) => ({
    n,
    h: Float32Array.from({ length: n * n }, random),
  }));
  function field({ n, h }, u, v) {
    const px = u * n,
      py = v * n,
      x = Math.floor(px),
      y = Math.floor(py);
    const smooth = (t) => t * t * (3 - 2 * t);
    const dx = smooth(px - x),
      dy = smooth(py - y),
      at = (a, b) => h[((y + b) % n) * n + ((x + a) % n)];
    return (
      (at(0, 0) * (1 - dx) + at(1, 0) * dx) * (1 - dy) +
      (at(0, 1) * (1 - dx) + at(1, 1) * dx) * dy
    );
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size,
        loft = field(levels[0], u, v),
        clump = field(levels[1], u, v),
        small = field(levels[2], u, v);
      const furrow = Math.pow(
        0.5 +
          0.5 * Math.cos(2 * Math.PI * (v * 9 + 0.62 * clump + 0.32 * loft)),
        5,
      );
      const tone =
        177 + 36 * loft + 25 * clump + 16 * small - 22 * furrow + 12 * random();
      const i = 4 * (y * size + x);
      pixels.data[i] = tone + 5;
      pixels.data[i + 1] = tone + 3;
      pixels.data[i + 2] = tone - 2;
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  ctx.lineCap = "round";
  ctx.lineWidth = 0.62;
  for (let i = 0; i < 6900; i++) {
    const x = random() * size,
      y = random() * size,
      length = 2 + random() * 12,
      dy = (random() - 0.43) * 5;
    ctx.strokeStyle =
      random() > 0.23 ? "rgba(255,252,236,.27)" : "rgba(90,81,63,.15)";
    const bend = (random() - 0.5) * 5;
    for (const offset of x + length >= size ? [0, -size] : [0]) {
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.quadraticCurveTo(
        x + offset + length * 0.49,
        y + bend,
        x + offset + length,
        y + dy,
      );
      ctx.stroke();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.025,
    roughness: 0.99,
    metalness: 0,
  });
}

export function compressedBale() {
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.095);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const roll =
      Math.cos(y * 22 + Math.sin(6 * x + z * 4)) * 0.013 +
      Math.sin(y * 37 + x * 11 + z * 8) * 0.009;
    const top = Math.max(0, (y - 0.36) / 0.14);
    pos.setXYZ(
      i,
      x * (1 + roll),
      y + top * 0.022 * Math.sin(x * 12 + z * 9),
      z * (1 + roll),
    );
  }
  geo.computeBoundingSphere();
  return geo;
}
