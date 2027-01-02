// Universal Speed / X-ray / Tear-away controller for every 3D model or
// schematic specimen that does not come from core/machine-models/index.js.
import * as T from "three";

// The edges of a mesh; of one that stands in many places, the edges at each.
function outline(mesh) {
  const edges = new T.EdgesGeometry(mesh.geometry, 24);
  if (!mesh.isInstancedMesh) return edges;
  const one = edges.getAttribute("position"),
    all = new Float32Array(one.count * 3 * mesh.count),
    place = new T.Matrix4(),
    at = new T.Vector3();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, place);
    for (let k = 0; k < one.count; k++)
      at.fromBufferAttribute(one, k)
        .applyMatrix4(place)
        .toArray(all, (i * one.count + k) * 3);
  }
  edges.dispose();
  return new T.BufferGeometry().setAttribute(
    "position",
    new T.BufferAttribute(all, 3),
  );
}

function farthest(parts, partRoot, middle) {
  const turn = new T.Matrix3().setFromMatrix4(partRoot.matrixWorld),
    far = new T.Vector3();
  let reach = 0;
  for (const { node, dir } of parts) {
    const box = new T.Box3().setFromObject(node);
    if (box.isEmpty()) continue;
    box
      .translate(dir.clone().applyMatrix3(turn))
      .translate(middle.clone().negate());
    far.set(
      Math.max(-box.min.x, box.max.x),
      Math.max(-box.min.y, box.max.y),
      Math.max(-box.min.z, box.max.z),
    );
    reach = Math.max(reach, far.length());
  }
  return reach;
}

export function createGenericInspector(root, radius, renderNow) {
  const parts = [];
  const meshes = [];
  const spinners = [];
  const movers = [];
  let hasCovers = false;

  // Descend through single wrapper groups (e.g. cardReader, CCTV) so individual
  // sub-components separate cleanly when Tear is dragged.
  let partRoot = root;
  while (
    partRoot.children.length === 1 &&
    partRoot.children[0].children?.length > 1
  ) {
    partRoot = partRoot.children[0];
  }

  const rootCenter = new T.Box3()
    .setFromObject(root)
    .getCenter(new T.Vector3());

  partRoot.children.forEach((child, idx) => {
    const base = child.position.clone();
    let dir;
    if (Array.isArray(child.userData?.explodeDir)) {
      dir = new T.Vector3(...child.userData.explodeDir);
    } else {
      const box = new T.Box3().setFromObject(child);
      const c = box.isEmpty() ? base.clone() : box.getCenter(new T.Vector3());
      dir = c.sub(rootCenter);
      if (dir.lengthSq() < 0.001) {
        const angle = (idx * 2.39996) % (Math.PI * 2);
        dir.set(
          Math.cos(angle) * 0.4,
          (idx % 3) * 0.25 + 0.15,
          Math.sin(angle) * 0.4,
        );
      } else {
        dir.multiplyScalar(0.85);
        dir.y += 0.08 * radius;
      }
    }
    parts.push({ node: child, base, dir });
  });

  // How far from the middle the outermost part comes when all are apart.
  const reach = farthest(parts, partRoot, rootCenter);

  root.traverse((obj) => {
    if (obj.userData?.spin)
      spinners.push({
        obj,
        axis: obj.userData.spin,
        baseRot: obj.rotation[obj.userData.spin],
      });
    if (typeof obj.userData?.flowOffset === "number")
      movers.push({ obj, offset: obj.userData.flowOffset });
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = mats.map((m) => {
        const copy = m.clone();
        // clone() leaves out what a surface adds to its shader.
        copy.onBeforeCompile = m.onBeforeCompile;
        copy.customProgramCacheKey = m.customProgramCacheKey;
        return copy;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      const isCover = Boolean(obj.userData?.cover);
      if (isCover) hasCovers = true;
      meshes.push({ mesh: obj, mats: cloned, isCover, edge: null });
    }
  });

  const hasMotion = movers.length > 0 || spinners.length > 0;
  // X-ray needs a marked shell and a separate inner part. Exposing it for a
  // single solid object only fades the object and leaves no useful interior.
  const hasInternals = meshes.some(({ isCover }) => !isCover);
  const canXray = hasCovers && hasInternals;
  if (!meshes.length) return null;
  let running = false;
  let speed = 1;
  let transparency = 0;
  let apartPct = 0;
  let phase = 0;
  let refresh = null;

  function ensureEdge(entry) {
    if (entry.edge || !entry.mesh.geometry) return;
    const wire = new T.LineSegments(
      outline(entry.mesh),
      new T.LineBasicMaterial({
        color: 0x48b8d0,
        transparent: true,
        opacity: 0.42,
      }),
    );
    wire.userData.owned = true;
    entry.mesh.add(wire);
    entry.edge = wire;
  }

  function applyXray() {
    for (const entry of meshes) {
      const fade = transparency > 0 && (!hasCovers || entry.isCover);
      const opacity = fade ? Math.max(0.08, 1 - transparency / 100) : 1;
      for (const m of entry.mats) {
        if (m.transparent !== fade) {
          m.transparent = fade;
          m.needsUpdate = true;
        }
        // Keep the shell from winning the depth test against the solid parts
        // behind it while it is translucent. Restore normal occlusion after.
        if (m.depthTest === fade) {
          m.depthTest = !fade;
          m.needsUpdate = true;
        }
        m.depthWrite = !fade;
        m.opacity = opacity;
      }
      if (fade && transparency >= 15) {
        ensureEdge(entry);
        entry.edge.visible = true;
      } else if (entry.edge) {
        entry.edge.visible = false;
      }
    }
  }

  function applyApart() {
    const k = apartPct / 100;
    for (const p of parts) {
      p.node.position.copy(p.base).addScaledVector(p.dir, k);
    }
  }

  function step(dt) {
    if (!running) return false;
    phase += dt * speed;
    if (spinners.length) {
      for (const s of spinners)
        s.obj.rotation[s.axis] = s.baseRot + phase * 2.4;
    }
    if (movers.length) {
      for (const m of movers) {
        const t = (phase * 0.35 + m.offset) % 1;
        m.obj.position.x = -0.78 + t * 1.56;
      }
    }
    return true;
  }

  const controls = () =>
    [
      {
        id: "run",
        title: running ? "Pause" : "Run",
        range: {
          label: "Speed",
          min: 0.25,
          max: 2.5,
          step: 0.25,
          value: speed,
          unit: "×",
        },
        pressed: running,
        disabled: false,
        tip: running ? "Pause animation" : "Run animated preview",
      },
      {
        id: "xray",
        title: "X-ray",
        range: {
          label: "X-ray",
          min: 0,
          max: 100,
          step: 1,
          value: transparency,
          unit: "%",
        },
        pressed: transparency > 0,
        disabled: false,
        tip:
          transparency > 0
            ? "Restore solid shells"
            : "Look through outer shells",
      },
      {
        id: "apart",
        title: apartPct > 0 ? "Join" : "Tear",
        range: {
          label: "Tear",
          min: 0,
          max: 100,
          step: 1,
          value: apartPct,
          unit: "%",
        },
        pressed: apartPct > 0,
        disabled: parts.length <= 1,
        tip:
          parts.length <= 1
            ? "Single solid mesh"
            : apartPct > 0
              ? "Reassemble parts"
              : "Separate parts for inspection",
      },
    ].filter(({ id }) =>
      id === "run" ? hasMotion : id === "xray" ? canXray : parts.length > 1,
    );
  return {
    simplified: true,
    onProgress(fn) {
      refresh = fn;
    },
    controls,
    use(id) {
      if (id === "run" && hasMotion) running = !running;
      else if (id === "xray" && canXray) {
        transparency = transparency > 0 ? 0 : 78;
        applyXray();
      } else if (id === "apart" && parts.length > 1) {
        apartPct = apartPct > 0 ? 0 : 100;
        applyApart();
      }
      refresh?.();
      renderNow();
    },
    adjust(id, value) {
      if (!Number.isFinite(value)) return;
      if (id === "run") {
        speed = Math.min(2.5, Math.max(0.25, Math.round(value / 0.25) * 0.25));
      } else if (id === "xray" && canXray) {
        transparency = Math.min(100, Math.max(0, Math.round(value)));
        applyXray();
      } else if (id === "apart" && parts.length > 1) {
        apartPct = Math.min(100, Math.max(0, Math.round(value)));
        applyApart();
      }
      refresh?.();
      renderNow();
    },
    step,
    reach,
    state: () => ({
      running,
      xray: transparency > 0,
      transparency,
      speed,
      apart: apartPct / 100,
      turn: phase,
      open: true,
    }),
    release() {
      refresh = null;
      for (const entry of meshes) {
        entry.edge?.geometry.dispose();
        entry.edge?.material.dispose();
        entry.mats.forEach((m) => m.dispose());
      }
    },
  };
}
