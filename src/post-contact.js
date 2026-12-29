import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
} from "three";

const contact = {
  // D01's paved apron reaches +0.015 m in campusPaving.
  elevation: 0.017,
  footprint: { spread: 1.06, opacity: 0.2 },
  foot: { spread: 2.6, opacity: 0.53 },
};
const side = 32;
const pixels = new Uint8Array(side * side * 4);
for (let y = 0; y < side; y++)
  for (let x = 0; x < side; x++) {
    const i = 4 * (y * side + x);
    const distance = Math.hypot(
      (2 * x) / (side - 1) - 1,
      (2 * y) / (side - 1) - 1,
    );
    pixels.set(
      [
        255,
        255,
        255,
        Math.round(255 * (1 - MathUtils.smoothstep(distance, 0.15, 1))),
      ],
      i,
    );
  }

export function postContact(parent, furniture, feet) {
  const positions = [],
    colors = [],
    coordinates = [],
    indices = [];
  function patch(x, z, width, depth, { spread, opacity }) {
    const dx = (width * spread) / 2,
      dz = (depth * spread) / 2,
      start = positions.length / 3;
    positions.push(
      x - dx,
      0,
      z - dz,
      x - dx,
      0,
      z + dz,
      x + dx,
      0,
      z + dz,
      x + dx,
      0,
      z - dz,
    );
    coordinates.push(0, 0, 0, 1, 1, 1, 1, 0);
    for (let i = 0; i < 4; i++) colors.push(1, 1, 1, opacity);
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  for (const {
    x,
    z,
    size: [width, , depth],
  } of furniture)
    patch(x, z, width, depth, contact.footprint);
  for (const { position, scale } of feet)
    patch(position.x, position.z, scale.x, scale.z, contact.foot);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
  geometry.setAttribute("uv", new Float32BufferAttribute(coordinates, 2));
  geometry.setIndex(indices);
  const map = new DataTexture(pixels, side, side);
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new MeshBasicMaterial({
    color: "#242723",
    map,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  });
  const shade = new Mesh(geometry, material);
  shade.name = "Guard furniture contact shadows";
  shade.position.y = contact.elevation;
  shade.userData.owned = true;
  shade.raycast = () => {};
  parent.add(shade);
}
