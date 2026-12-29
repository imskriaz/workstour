import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready;
for (const name of ["visitor", "operator", "technician"]) {
  const root = new URL("../public/people/", import.meta.url),
    file = readFileSync(new URL(name + ".glb", root));
  const jsonEnd = 20 + file.readUInt32LE(12),
    glb = JSON.parse(file.toString("utf8", 20, jsonEnd)),
    data = jsonEnd + 8;
  function read(id) {
    const a = glb.accessors[id],
      v = glb.bufferViews[a.bufferView],
      count = a.count * { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type];
    const Type = a.componentType === 5126 ? Float32Array : Uint16Array;
    return new Type(
      file.buffer,
      file.byteOffset + data + (v.byteOffset || 0) + (a.byteOffset || 0),
      count,
    );
  }
  const parts = glb.meshes[0].primitives,
    chunks = [],
    lengths = [];
  for (const part of parts) {
    const position = read(part.attributes.POSITION),
      normal = read(part.attributes.NORMAL),
      uv = read(part.attributes.TEXCOORD_0);
    const attrs = new Float32Array((position.length / 3) * 5);
    for (let i = 0; i < attrs.length / 5; i++) {
      attrs.set(normal.subarray(i * 3, i * 3 + 3), i * 5);
      attrs.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3);
    }
    const indices = new Uint32Array(read(part.indices));
    for (const ratio of [0.3, 0.095]) {
      const [reduced] = MeshoptSimplifier.simplifyWithAttributes(
        indices,
        position,
        3,
        attrs,
        5,
        [0.16, 0.16, 0.16, 0.35, 0.35],
        null,
        Math.max(3, Math.floor((indices.length * ratio) / 3) * 3),
        0.061,
        ["RegularizeLight"],
      );
      lengths.push(reduced.length);
      chunks.push(Buffer.from(new Uint16Array(reduced).buffer));
    }
  }
  const header = Buffer.from(
    new Uint32Array([parts.length, ...lengths]).buffer,
  );
  writeFileSync(
    new URL(name + ".lod", root),
    Buffer.concat([header, ...chunks]),
  );
  console.log(
    name,
    parts.reduce((n, p) => n + glb.accessors[p.indices].count, 0) / 3,
    lengths.filter((_, i) => i % 2 === 0).reduce((n, v) => n + v, 0) / 3,
    lengths.filter((_, i) => i % 2).reduce((n, v) => n + v, 0) / 3,
  );
}
