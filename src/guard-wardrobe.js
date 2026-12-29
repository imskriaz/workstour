import { KHAKI_GUARD_UNIFORM } from "../core/door-post.js";
import { fitGuardCuffs } from "./guard-cuffs.js";

const shirtName = "Uniform shirt";
const trouserName = "Uniform trousers";

// Design tints in linear RGB for the visitor rig's existing warm cloth weave.
const khakiTints = new Map([
  [shirtName, [2.25, 2.02, 1.87]],
  [trouserName, [1.82, 1.66, 1.63]],
]);

// Design fit in metres on the visitor rig. Shade the belt on the existing
// surfaces in their rest coordinates so it follows their folds when skinned.
const belt = { bottom: 1.068, top: 1.102, halfWidth: 0.18 };

function addBelt(shader) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 beltRest;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nbeltRest = position.xy;",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec2 beltRest;")
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
        float beltEdge = min(
          min(beltRest.y - ${belt.bottom}, ${belt.top} - beltRest.y),
          ${belt.halfWidth} - abs(beltRest.x)
        );
        float beltFeather = max(fwidth(beltEdge), 0.0001);
        diffuseColor.rgb = mix(
          diffuseColor.rgb, vec3(0.019, 0.017, 0.015),
          smoothstep(-beltFeather, beltFeather, beltEdge)
        );`,
    );
}

function khakiMaterial(uniforms, original, weave) {
  const key = original.name + "/" + KHAKI_GUARD_UNIFORM;
  if (!uniforms.has(key)) {
    const khaki = original.clone();
    khaki.map = weave;
    khaki.color.setRGB(...khakiTints.get(original.name));
    khaki.onBeforeCompile = addBelt;
    uniforms.set(key, khaki);
  }
  return uniforms.get(key);
}

export function guardWardrobe() {
  let uniform, detail, apply, fitCuffs;
  return {
    fit(model, { uniforms, guardFits }, skins, level) {
      detail = level;
      const garments = [];
      let skin, shirt;
      model.traverse((mesh) => {
        if (!mesh.isSkinnedMesh) return;
        const original = mesh.material;
        if (khakiTints.has(original.name)) garments.push({ mesh, original });
        if (original.name === "Skin") skin = mesh;
        if (original.name === shirtName) shirt = mesh;
      });
      const weave = garments.find(
        ({ original }) => original.name === trouserName,
      )?.original.map;
      if (!weave) return;
      if (skin && shirt) {
        const levels = (mesh) =>
          skins.find((entry) => entry.mesh === mesh)?.geometries ?? [
            mesh.geometry,
          ];
        const skinLevels = levels(skin),
          shirtLevels = levels(shirt);
        fitCuffs = () => {
          const bare = skinLevels[detail] ?? skinLevels[0];
          const sleeve = shirtLevels[detail] ?? shirtLevels[0];
          if (uniform !== KHAKI_GUARD_UNIFORM) {
            skin.geometry = bare;
            return;
          }
          if (!guardFits.has(bare)) {
            const fitted = fitGuardCuffs(skin, bare, sleeve);
            if (fitted !== bare) guardFits.set(bare, fitted);
          }
          skin.geometry = guardFits.get(bare) ?? bare;
        };
      }
      apply = () => {
        for (const { mesh, original } of garments) {
          mesh.material =
            uniform === KHAKI_GUARD_UNIFORM
              ? khakiMaterial(uniforms, original, weave)
              : original;
        }
        fitCuffs?.();
      };
      apply();
    },
    setDetail(level) {
      detail = level;
      fitCuffs?.();
    },
    set(next) {
      if (uniform === next) return;
      uniform = next;
      apply?.();
    },
  };
}
