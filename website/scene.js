// Interactive Three.js hero preview of a textile industrial park.
// Self-hosted via vendor/three.module.min.js (zero external requests).
// Falls back cleanly to the static loom photograph when WebGL is unavailable.
const canvasWrap = document.getElementById("hero-canvas-wrap");
const fallbackImg = document.querySelector(".stage-fallback");

function canRunWebGL() {
  try {
    const test = document.createElement("canvas");
    return Boolean(
      test.getContext("webgl2", { antialias: true }) ||
        test.getContext("webgl", { antialias: true }),
    );
  } catch {
    return false;
  }
}

export async function mountHeroScene() {
  if (!canvasWrap || !canRunWebGL()) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let THREE;
  try {
    THREE = await import("./vendor/three.module.min.js");
  } catch {
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasWrap.append(renderer.domElement);
  canvasWrap.hidden = false;
  if (fallbackImg) fallbackImg.classList.add("is-hidden");

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 140);
  const basePos = new THREE.Vector3(21.5, 15.2, 21.5);
  camera.position.copy(basePos);
  camera.lookAt(0, 0.7, 0);

  // Lighting matching Works Tour deep-teal / warm-gold theme
  const hemi = new THREE.HemisphereLight(0xcbe6ec, 0x163842, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe1ad, 2.25);
  sun.position.set(14, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 55;
  const d = 13;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x4ea6b8, 0.85);
  rim.position.set(-14, 9, -12);
  scene.add(rim);

  const park = new THREE.Group();
  scene.add(park);

  // Shared materials
  const mat = (color, roughness = 0.72, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const slabMat = mat(0x163a44, 0.9, 0.05);
  const groundMat = mat(0xd8e0dc, 0.94, 0.02);
  const roadMat = mat(0x233840, 0.86, 0.05);
  const laneMat = mat(0xf2b45f, 0.55, 0.1);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1f7185,
    roughness: 0.18,
    metalness: 0.35,
  });
  const wallLight = mat(0xece9de, 0.8, 0.04);
  const wallWarm = mat(0xd9d2c2, 0.84, 0.04);
  const roofDark = mat(0x1b4754, 0.68, 0.2);
  const roofSlate = mat(0x2a5663, 0.66, 0.22);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7db8c4,
    roughness: 0.18,
    metalness: 0.55,
    emissive: 0x123a46,
    emissiveIntensity: 0.35,
  });
  const goldMat = mat(0xf2b45f, 0.38, 0.55);
  const treeDark = mat(0x2a695e, 0.85, 0.02);
  const treeMid = mat(0x3b816f, 0.85, 0.02);
  const trunkMat = mat(0x4b3d33, 0.92, 0.02);

  // Elevated architectural plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.9, 17.6),
    slabMat,
  );
  plinth.position.y = -0.46;
  plinth.receiveShadow = true;
  park.add(plinth);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(18.6, 0.16, 16.6),
    groundMat,
  );
  deck.position.y = 0.04;
  deck.receiveShadow = true;
  park.add(deck);

  // Brass edge trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.08, 16.8), goldMat);
  trim.position.y = -0.04;
  park.add(trim);

  // River ribbon on the east flank
  const river = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 16.6),
    waterMat,
  );
  river.position.set(7.9, 0.06, 0);
  river.receiveShadow = true;
  park.add(river);

  // Main spine road + cross lane
  const roadMain = new THREE.Mesh(
    new THREE.BoxGeometry(16.0, 0.04, 1.85),
    roadMat,
  );
  roadMain.position.set(-1.3, 0.14, 1.4);
  roadMain.receiveShadow = true;
  park.add(roadMain);

  const roadCross = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.04, 16.6),
    roadMat,
  );
  roadCross.position.set(-0.9, 0.14, 0);
  roadCross.receiveShadow = true;
  park.add(roadCross);

  for (let x = -7.8; x <= 5.2; x += 2.2) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.05, 0.08),
      laneMat,
    );
    dash.position.set(x, 0.15, 1.4);
    park.add(dash);
  }

  // Multi-storey production block (Offices / Garments)
  const makeBuilding = (x, z, w, h, d, floors, wall, roof) => {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.35, 0.24, d + 0.35),
      roof,
    );
    cap.position.y = h + 0.12;
    cap.castShadow = true;
    g.add(cap);

    const winGeo = new THREE.BoxGeometry(w * 0.82, 0.36, 0.08);
    for (let f = 0; f < floors; f++) {
      const y = 0.72 + f * ((h - 0.8) / Math.max(1, floors));
      for (const side of [-1, 1]) {
        const band = new THREE.Mesh(winGeo, glassMat);
        band.position.set(0, y, side * (d / 2 + 0.01));
        g.add(band);
      }
    }
    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.38, 0.14, 0.16),
      goldMat,
    );
    accent.position.set(0, h + 0.28, d / 2 + 0.12);
    g.add(accent);
    park.add(g);
    return g;
  };

  // North-light textile shed
  const makeShed = (x, z, w, d, bays, wall = wallLight, roof = roofDark) => {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const baseH = 1.65;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), wall);
    body.position.y = baseH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const bayW = w / bays;
    for (let i = 0; i < bays; i++) {
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(bayW * 0.92, 0.52, d + 0.15),
        roof,
      );
      ridge.position.set(-w / 2 + bayW * (i + 0.5), baseH + 0.22, 0);
      ridge.rotation.z = 0.14;
      ridge.castShadow = true;
      g.add(ridge);

      const skylight = new THREE.Mesh(
        new THREE.BoxGeometry(bayW * 0.88, 0.22, d - 0.2),
        glassMat,
      );
      skylight.position.set(-w / 2 + bayW * (i + 0.5) - 0.12, baseH + 0.36, 0);
      g.add(skylight);
    }

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.55, 0.1, 0.8),
      goldMat,
    );
    canopy.position.set(0, 1.15, d / 2 + 0.38);
    canopy.castShadow = true;
    g.add(canopy);
    park.add(g);
    return g;
  };

  // Populate compact industrial park composition
  makeBuilding(-5.2, -3.5, 4.4, 3.8, 3.4, 4, wallLight, roofDark);
  makeShed(2.8, -4.1, 5.4, 3.2, 4, wallLight, roofSlate);
  makeShed(2.8, -0.8, 4.8, 2.2, 3, wallWarm, roofDark);
  makeShed(-5.1, 4.8, 5.2, 2.9, 4, wallLight, roofSlate);
  makeBuilding(2.4, 4.7, 3.9, 2.75, 2.8, 3, wallWarm, roofDark);

  // Elevated gold skywalk joining offices & wet hall
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.42, 0.8),
    glassMat,
  );
  bridge.position.set(-1.3, 2.35, -3.4);
  bridge.castShadow = true;
  park.add(bridge);
  const bridgeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.12, 0.9),
    goldMat,
  );
  bridgeFloor.position.set(-1.3, 2.1, -3.4);
  park.add(bridgeFloor);

  // Riverside gate & reception kiosk
  const gate = new THREE.Group();
  gate.position.set(-0.9, 0.12, 7.2);
  const arch = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 0.55), roofDark);
  arch.position.y = 1.65;
  arch.castShadow = true;
  gate.add(arch);
  for (const side of [-1.25, 1.25]) {
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.65, 0.34),
      goldMat,
    );
    col.position.set(side, 0.825, 0);
    col.castShadow = true;
    gate.add(col);
  }
  park.add(gate);

  // Stylised trees
  const trees = [
    [-8.1, -6.5],
    [-8.0, -2.5],
    [-8.0, 2.8],
    [-7.9, 6.2],
    [5.8, -6.1],
    [5.8, -2.2],
    [5.7, 3.4],
    [5.7, 6.4],
    [-2.4, 6.5],
  ];
  for (const [i, [x, z]] of trees.entries()) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.65, 6),
      trunkMat,
    );
    trunk.position.y = 0.32;
    g.add(trunk);
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46 + (i % 3) * 0.08, 0),
      i % 2 === 0 ? treeDark : treeMid,
    );
    crown.position.y = 0.92;
    crown.castShadow = true;
    g.add(crown);
    park.add(g);
  }

  // Animated electric shuttle cart on the spine road
  const shuttle = new THREE.Group();
  const sBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.24, 0.56),
    mat(0x0c2a33, 0.45, 0.4),
  );
  sBase.position.y = 0.22;
  sBase.castShadow = true;
  const sRoof = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.08, 0.52),
    goldMat,
  );
  sRoof.position.y = 0.72;
  sRoof.castShadow = true;
  const sSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, 0.46),
    wallLight,
  );
  sSeat.position.y = 0.42;
  shuttle.add(sBase, sSeat, sRoof);
  shuttle.position.set(-4, 0.16, 1.4);
  park.add(shuttle);

  // Subtle floating riverside beacon/marker ring
  const beacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.06, 10, 32),
    goldMat,
  );
  beacon.rotation.x = Math.PI / 2;
  beacon.position.set(7.9, 0.5, 1.4);
  park.add(beacon);

  // Pointer parallax & drag tilt
  let targetYaw = 0;
  let targetPitch = 0;
  let currentYaw = 0;
  let currentPitch = 0;
  let dragging = false;
  let lastX = 0;

  const onPointerMove = (event) => {
    const rect = canvasWrap.getBoundingClientRect();
    if (dragging) {
      targetYaw += (event.clientX - lastX) * 0.008;
      lastX = event.clientX;
      return;
    }
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    targetYaw = nx * 0.26;
    targetPitch = ny * 0.1;
  };
  canvasWrap.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    canvasWrap.setPointerCapture?.(e.pointerId);
  });
  addEventListener("pointerup", () => {
    dragging = false;
  });
  canvasWrap.addEventListener("pointermove", onPointerMove, { passive: true });
  canvasWrap.addEventListener(
    "pointerleave",
    () => {
      if (!dragging) {
        targetYaw = 0;
        targetPitch = 0;
      }
    },
    { passive: true },
  );

  const resize = () => {
    const w = Math.max(1, canvasWrap.clientWidth);
    const h = Math.max(1, canvasWrap.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // Keep the entire plinth cleanly framed on both wide and narrow containers.
    const distScale = aspect < 1.35 ? 1.35 / aspect : 1;
    basePos.set(21.5 * distScale, 15.2 * distScale, 21.5 * distScale);
    camera.updateProjectionMatrix();
    camera.position.set(
      basePos.x,
      basePos.y + currentPitch * 3.5,
      basePos.z - currentPitch * 2.5,
    );
    camera.lookAt(0, 0.7, 0);
    renderer.render(scene, camera);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvasWrap);

  const clock = new THREE.Clock();
  let frameId = 0;

  const renderFrame = () => {
    const t = clock.getElapsedTime();
    if (!reduced) {
      // Gentle living motion: shuttle gliding across spine road, gentle beacon hover
      const span = 11.4;
      const cycle = (t * 0.18) % 2;
      const dir = cycle < 1 ? 1 : -1;
      const progress = cycle < 1 ? cycle : 2 - cycle;
      shuttle.position.x = -6.8 + progress * span;
      shuttle.position.z = dir > 0 ? 1.05 : 1.75;
      shuttle.rotation.y = dir > 0 ? 0 : Math.PI;
      beacon.position.y = 0.5 + Math.sin(t * 1.8) * 0.12;
      beacon.scale.setScalar(1 + Math.sin(t * 1.8) * 0.08);
      park.rotation.y = Math.sin(t * 0.16) * 0.08 + currentYaw;
    } else {
      park.rotation.y = currentYaw;
    }
    currentYaw += (targetYaw - currentYaw) * 0.06;
    currentPitch += (targetPitch - currentPitch) * 0.06;
    camera.position.set(
      basePos.x,
      basePos.y + currentPitch * 3.5,
      basePos.z - currentPitch * 2.5,
    );
    camera.lookAt(0, 0.9, 0);
    renderer.render(scene, camera);
    if (!reduced && !document.hidden)
      frameId = requestAnimationFrame(renderFrame);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else if (!reduced && !frameId) {
      clock.start();
      frameId = requestAnimationFrame(renderFrame);
    }
  });

  renderFrame();
}

mountHeroScene();
