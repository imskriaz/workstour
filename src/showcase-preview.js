// Auto-playing limited 3D showcase controller for the 5 capability tabs on /.
// Reuses scene builders from src/showcase-scenes.js and pauses immediately
// whenever the visitor drags, zooms, clicks or adjusts a slider.
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  BADGES,
  BAY,
  MODES,
  POSES,
  applyCoverOpacity,
  makeClusterTexture,
  makeFloorTexture,
  populateScene,
} from "./showcase-scenes.js";
import { createLiveMapPreview } from "./live-map-preview.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function createMapOnlyPreview() {
  const map = createLiveMapPreview();
  return {
    mountInto(host, mode) {
      if (!host) return;
      const image = host.querySelector("img");
      if (mode === "park") {
        image && (image.hidden = true);
        host.classList.add("has-3d");
        if (map.element.parentNode !== host) host.append(map.element);
        map.setActive(true);
      } else {
        map.setActive(false);
        map.element.remove();
        image && (image.hidden = false);
      }
    },
    dispose() {
      map.dispose();
    },
  };
}

export function createShowcasePreview() {
  const stage = el("div", "cap-3d-stage");
  const canvas = document.createElement("canvas");
  canvas.className = "cap-3d-canvas";
  canvas.setAttribute("aria-label", "Auto-playing limited 3D preview.");
  const badge = el("span", "cap-3d-badge", BADGES.watch);
  const topRight = el("div", "cap-3d-top-right");
  const autoBtn = el("button", "cap-3d-reset cap-3d-icon-btn");
  autoBtn.type = "button";
  autoBtn.setAttribute("aria-pressed", "true");
  const resetBtn = el("button", "cap-3d-reset cap-3d-icon-btn");
  resetBtn.type = "button";
  resetBtn.title = "Reset view";
  resetBtn.setAttribute("aria-label", "Reset view");
  resetBtn.innerHTML =
    '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.2 8a4.8 4.8 0 1 1 1.4 3.4M3.2 11.4V8h3.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  topRight.append(autoBtn, resetBtn);
  const hint = el(
    "span",
    "cap-3d-hint",
    "Auto-playing · Drag or click to pause & inspect",
  );
  const reply = el("div", "cap-3d-reply");
  reply.setAttribute("role", "status");
  reply.hidden = true;
  const controls = el("div", "cap-3d-controls");
  controls.hidden = true;
  const runBtn = el("button", "cap-3d-toggle", "Pause");
  runBtn.type = "button";
  runBtn.setAttribute("aria-pressed", "true");
  const mkSlider = (label, max) => {
    const w = el("label", "cap-3d-slider");
    const inp = document.createElement("input");
    Object.assign(inp, { type: "range", min: "0", max, value: "0" });
    const caption = el("span", "", label + " 0%");
    inp.setAttribute("aria-label", label);
    const refresh = () => {
      caption.textContent = label + " " + inp.value + "%";
    };
    inp.addEventListener("input", refresh);
    w.append(caption, inp);
    return { w, inp, refresh };
  };
  const xray = mkSlider("X-ray", "90");
  const split = mkSlider("Split", "100");
  controls.append(runBtn, xray.w, split.w);
  const crewBar = el("div", "cap-crew-bar");
  crewBar.setAttribute("role", "group");
  crewBar.setAttribute("aria-label", "Ask the floor crew");
  crewBar.hidden = true;
  const crewRoleBtns = [
    ["operator", "Operator"],
    ["supervisor", "Supervisor"],
    ["guard", "Guard"],
  ].map(([role, label]) => {
    const b = el("button", "cap-crew-chip", label);
    b.type = "button";
    b.dataset.crewRole = role;
    b.setAttribute("aria-pressed", "false");
    crewBar.append(b);
    return b;
  });
  const crewTopics = [
    ["safety", "Safety?"],
    ["entry", "Entry?"],
    ["output", "Output?"],
  ].map(([topic, label]) => {
    const b = el("button", "cap-crew-chip is-topic", label);
    b.type = "button";
    b.dataset.crewTopic = topic;
    crewBar.append(b);
    return b;
  });
  stage.append(canvas, badge, topRight, reply, hint, controls, crewBar);

  let liveMap = null;
  let fallbackImage = null;
  let readyTimer = 0;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch {
    return createMapOnlyPreview();
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new T.Scene();
  scene.background = new T.Color(0x0a1a22);
  scene.fog = new T.Fog(0x0a1a22, 9.5, 22);
  scene.add(new T.HemisphereLight(0xd9f2ff, 0x263840, 1.38));
  const key = new T.DirectionalLight(0xfff0d6, 1.9);
  key.position.set(4.5, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -5,
    right: 5,
    top: 4,
    bottom: -4,
    near: 1,
    far: 18,
  });
  const rim = new T.DirectionalLight(0x48b8d0, 0.78);
  rim.position.set(-4, 3.5, -4);
  scene.add(key, rim);

  const floorTex = makeFloorTexture();
  const clusterTex = makeClusterTexture();
  const floorGeo = new T.BoxGeometry(BAY.w, 0.14, BAY.d);
  const floorMat = new T.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.1,
  });
  const floorMesh = new T.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -0.07;
  floorMesh.receiveShadow = true;
  const curbMat = new T.MeshStandardMaterial({
    color: 0x263e49,
    roughness: 0.85,
  });
  const curbN = new T.Mesh(new T.BoxGeometry(BAY.w + 0.16, 0.1, 0.1), curbMat);
  curbN.position.set(0, 0.05, -BAY.d / 2 - 0.05);
  const curbL = new T.Mesh(new T.BoxGeometry(0.1, 0.1, BAY.d + 0.16), curbMat);
  curbL.position.set(-BAY.w / 2 - 0.05, 0.05, 0);
  const curbR = curbL.clone();
  curbR.position.x = BAY.w / 2 + 0.05;
  scene.add(floorMesh, curbN, curbL, curbR);

  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 40);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, {
    enableDamping: true,
    dampingFactor: 0.08,
    enablePan: true,
    screenSpacePanning: false,
    minDistance: 1.5,
    maxDistance: 8.6,
    maxPolarAngle: Math.PI * 0.48,
    minPolarAngle: 0.18,
  });
  const clampTarget = () => {
    orbit.target.x = Math.max(-BAY.panX, Math.min(BAY.panX, orbit.target.x));
    orbit.target.z = Math.max(-BAY.panZ, Math.min(BAY.panZ, orbit.target.z));
    orbit.target.y = Math.max(0.2, Math.min(1.5, orbit.target.y));
  };
  orbit.addEventListener("change", clampTarget);

  const content = new T.Group();
  scene.add(content);
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  const basePos = new T.Vector3();
  const baseTarget = new T.Vector3();

  let state = {
    builtMachines: [],
    people: [],
    interactive: [],
    extraDisposables: [],
    flowBatches: [],
    flowArrows: [],
    campusPins: [],
    heroBuilt: null,
  };
  let activeMode = "",
    autoPlay = true,
    machineRun = true,
    visible = false,
    disposed = false,
    raf = 0,
    last = performance.now(),
    modeClock = 0,
    replyTimer = 0,
    downAt = null,
    activeSpeaker = null,
    speakerTimer = 0,
    selectedRole = "supervisor";

  const showScene = () => {
    canvas.hidden = false;
    if (fallbackImage) fallbackImage.hidden = true;
    stage.dataset.loading = "false";
  };
  const waitForCrew = () => {
    clearTimeout(readyTimer);
    const started = performance.now();
    const check = () => {
      if (activeMode !== "crew") return;
      const ready =
        state.people.length > 0 &&
        state.people.every((person) => person.group.userData.modelReady);
      if (ready || performance.now() - started > 8000) {
        showScene();
        return;
      }
      readyTimer = setTimeout(check, 80);
    };
    check();
  };

  const syncButtons = () => {
    xray.refresh();
    split.refresh();
    runBtn.disabled = Number(split.inp.value) > 0;
    if (runBtn.disabled) machineRun = false;
    autoBtn.hidden = false;
    hint.hidden = activeMode === "park" || activeMode === "crew";
    crewBar.hidden = activeMode !== "crew";
    const autoLabel =
      activeMode === "operate"
        ? autoPlay
          ? "Pause orbit"
          : "Play orbit"
        : autoPlay
          ? "Pause tour"
          : "Play tour";
    autoBtn.innerHTML = autoPlay
      ? '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" rx="0.8" fill="currentColor"/><rect x="9.5" y="3" width="3" height="10" rx="0.8" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.2 2.8 13 8l-8.8 5.2V2.8Z" fill="currentColor"/></svg>';
    autoBtn.title = autoLabel;
    autoBtn.setAttribute("aria-label", autoLabel);
    autoBtn.setAttribute("aria-pressed", String(autoPlay));
    runBtn.textContent = runBtn.disabled
      ? "Rejoin first"
      : machineRun
        ? "Stop machine"
        : "Run machine";
    runBtn.setAttribute("aria-pressed", String(machineRun));
    hint.textContent = autoPlay
      ? "Auto-playing · Drag or click to pause & inspect"
      : "Drag to orbit · Select an item to inspect";
  };
  const speakWith = (person, topic = "") => {
    if (!person) return;
    pauseAuto();
    activeSpeaker = person;
    speakerTimer = 4.2;
    selectedRole = person.roleKey || selectedRole;
    for (const p of state.people) {
      const hit = p === person;
      p.group.userData.talking = hit;
      if (p.ringMat) p.ringMat.opacity = hit ? 0.85 : 0;
    }
    for (const b of crewRoleBtns)
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.crewRole === selectedRole),
      );
    const meta = person.group.userData.demoMeta;
    const text = (topic && meta?.replies?.[topic]) || meta?.note || "";
    showReply(`${meta?.label || "Crew"}: ${text}`);
  };
  for (const b of crewRoleBtns) {
    b.onclick = () => {
      const p = state.people.find(
        (item) => item.roleKey === b.dataset.crewRole,
      );
      if (p) speakWith(p, "safety");
    };
  }
  for (const b of crewTopics) {
    b.onclick = () => {
      const p =
        state.people.find((item) => item.roleKey === selectedRole) ||
        state.people[0];
      if (p) speakWith(p, b.dataset.crewTopic);
    };
  }
  const showReply = (text) => {
    reply.textContent = text;
    reply.hidden = false;
    clearTimeout(replyTimer);
    replyTimer = setTimeout(() => (reply.hidden = true), 4800);
  };
  const pauseAuto = () => {
    if (!autoPlay) return;
    autoPlay = false;
    syncButtons();
  };
  const clearContent = () => {
    state.builtMachines.forEach((m) => m.dispose());
    state.people.forEach((p) => p.dispose());
    state.extraDisposables.forEach((d) => d.dispose());
    content.clear();
    reply.hidden = true;
    state = {
      builtMachines: [],
      people: [],
      interactive: [],
      extraDisposables: [],
      flowBatches: [],
      flowArrows: [],
      campusPins: [],
      heroBuilt: null,
    };
  };
  const setCameraPose = (mode) => {
    const [pos, tgt] = POSES[mode] || POSES.watch;
    basePos.set(...pos);
    baseTarget.set(...tgt);
    orbit.cursor.copy(baseTarget);
    orbit.enableDamping = false;
    orbit.update();
    orbit.enableDamping = true;
    camera.position.copy(basePos);
    orbit.target.copy(baseTarget);
    clampTarget();
    orbit.update();
  };
  const buildMode = (mode) => {
    const next = MODES.has(mode) ? mode : "watch";
    if (activeMode === next) return;
    activeMode = next;
    downAt = null;
    clearContent();
    modeClock = 0;
    autoPlay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    machineRun = autoPlay;
    xray.inp.value = "0";
    split.inp.value = "0";
    badge.textContent = BADGES[next];
    controls.hidden = next !== "operate";
    syncButtons();
    if (next === "park") {
      controls.hidden = true;
      canvas.hidden = true;
      if (fallbackImage) fallbackImage.hidden = true;
      stage.dataset.loading = "false";
      liveMap ??= createLiveMapPreview({
        onSelect: (campus) =>
          showReply(
            `${campus.name} — ${campus.floors.length} floors in the live map.`,
          ),
        onAutoChange: (next) => {
          autoPlay = next;
          syncButtons();
        },
      });
      if (liveMap.element.parentNode !== stage) stage.append(liveMap.element);
      liveMap.setAuto(autoPlay);
      liveMap.setVisible(visible);
      liveMap.setActive(true);
      return;
    }
    liveMap?.setActive(false);
    liveMap?.element.remove();
    canvas.hidden = true;
    stage.dataset.loading = next === "crew" ? "true" : "false";
    floorMat.map = next === "park" ? clusterTex : floorTex;
    floorMat.needsUpdate = true;
    curbN.visible = curbL.visible = curbR.visible = next !== "park";
    activeSpeaker = null;
    speakerTimer = 0;
    selectedRole = "supervisor";
    for (const b of crewRoleBtns)
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.crewRole === selectedRole),
      );
    state = populateScene(next, content);
    setCameraPose(next);
    syncButtons();
    if (next === "crew") waitForCrew();
    else showScene();
  };

  autoBtn.onclick = () => {
    autoPlay = !autoPlay;
    if (activeMode === "park") liveMap?.setAuto(autoPlay);
    else if (activeMode !== "operate") machineRun = autoPlay;
    syncButtons();
  };
  runBtn.onclick = () => {
    machineRun = !machineRun;

    syncButtons();
  };
  xray.inp.oninput = () => {
    pauseAuto();
    if (state.heroBuilt)
      applyCoverOpacity(state.heroBuilt, Number(xray.inp.value));
  };
  split.inp.oninput = () => {
    pauseAuto();
    syncButtons();
    if (state.heroBuilt) state.heroBuilt.spread(Number(split.inp.value) / 100);
  };
  resetBtn.onclick = () => {
    if (activeMode === "park") {
      liveMap?.reset();
      showReply("Live map reset to all 21 campuses.");
      return;
    }
    pauseAuto();
    setCameraPose(activeMode);
    if (activeMode === "operate" && state.heroBuilt) {
      xray.inp.value = "0";
      split.inp.value = "0";
      applyCoverOpacity(state.heroBuilt, 0);
      state.heroBuilt.spread(0);
      syncButtons();
    }
  };

  canvas.addEventListener("pointerdown", (e) => {
    downAt =
      e.isPrimary && e.button === 0
        ? { x: e.clientX, y: e.clientY, id: e.pointerId }
        : null;
    pauseAuto();
  });
  canvas.addEventListener("wheel", pauseAuto, { passive: true });
  canvas.addEventListener("pointercancel", () => {
    downAt = null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5)
      downAt = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (downAt?.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    downAt = null;
    if (moved > 5) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(state.interactive, true);
    if (hits.length) {
      let node = hits[0].object;
      while (node && !node.userData.demoMeta) node = node.parent;
      const meta = node?.userData?.demoMeta;
      if (meta?.kind === "machine") {
        if (activeMode !== "operate")
          meta.machine.active = !meta.machine.active;
        showReply(`${meta.label} — ${meta.note}`);
        return;
      }
      if (meta?.kind === "person" && meta.person) {
        speakWith(meta.person, "safety");
        return;
      }
      if (meta) return showReply(`${meta.label}: ${meta.note}`);
    }
    const fh = raycaster.intersectObject(floorMesh, false)[0];
    if (fh) {
      orbit.target.x = fh.point.x;
      orbit.target.z = fh.point.z;
      clampTarget();
      orbit.update();
      showReply("Paused & focused here (log in for all 489 floors).");
    }
  });

  const fit = () => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    orbit.maxTargetRadius =
      orbit.minDistance *
      Math.sin(
        Math.atan(
          Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
        ),
      ) *
      0.8;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);

  const loop = (now) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden || activeMode === "park")
      return void (last = now);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (machineRun)
      state.builtMachines.forEach((m) => {
        if (m.active !== false) m.step(dt * 0.28 * Math.PI * 2);
      });
    // Always step GLTF character mixers so crew breathe and idle naturally
    // instead of freezing in stiff bind pose.
    for (const p of state.people) p.setMotion?.(0, 0, false, dt);
    if (speakerTimer > 0) {
      speakerTimer -= dt;
      if (speakerTimer <= 0 && activeSpeaker) {
        activeSpeaker.group.userData.talking = false;
        if (activeSpeaker.ringMat) activeSpeaker.ringMat.opacity = 0;
        activeSpeaker = null;
      }
    }
    if (autoPlay) {
      modeClock += dt;
      const angle =
        activeMode === "park"
          ? modeClock * 0.22
          : Math.sin(modeClock * 0.35) * (activeMode === "crew" ? 0.36 : 0.44);
      const rad = Math.hypot(
        basePos.x - baseTarget.x,
        basePos.z - baseTarget.z,
      );
      const baseA = Math.atan2(
        basePos.x - baseTarget.x,
        basePos.z - baseTarget.z,
      );
      camera.position.set(
        baseTarget.x + Math.sin(baseA + angle) * rad,
        basePos.y,
        baseTarget.z + Math.cos(baseA + angle) * rad,
      );
      orbit.target.copy(baseTarget);
      if (activeMode === "trace") {
        for (const b of state.flowBatches) {
          const t = (modeClock * 0.22 + b.offset) % 1;
          b.mesh.position.set(
            -2.1 + t * 4.2,
            0.14 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.12,
            0.85,
          );
        }
        state.flowArrows.forEach(
          (a, i) =>
            (a.mat.opacity =
              0.45 + 0.5 * Math.sin(modeClock * 4.2 - i * 1.4) ** 2),
        );
      } else if (activeMode === "park") {
        for (const p of state.campusPins)
          p.pin.position.y =
            p.baseY + Math.sin(modeClock * 2.5 + p.phase) * 0.03;
      } else if (activeMode === "crew") {
        state.people.forEach(
          (p, i) =>
            (p.group.rotation.y =
              p.baseTurn +
              (p === activeSpeaker
                ? 0
                : Math.sin(modeClock * 0.7 + i * 1.6) * 0.08)),
        );
      }
    }
    orbit.update();
    renderer.render(scene, camera);
  };

  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          ([e]) => {
            visible = Boolean(e?.isIntersecting);
            liveMap?.setVisible(visible);
          },
          { rootMargin: "120px" },
        )
      : null;
  if (io) io.observe(stage);
  else visible = true;
  raf = requestAnimationFrame(loop);

  return {
    mountInto(host, mode) {
      if (!host) return;
      fallbackImage = host.querySelector("img");
      if (fallbackImage) fallbackImage.hidden = activeMode === mode;
      host.classList.add("has-3d");
      if (stage.parentNode !== host) host.append(stage);
      buildMode(mode);
      fit();
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      clearTimeout(readyTimer);
      clearTimeout(replyTimer);
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro.disconnect();
      clearContent();
      orbit.dispose();
      liveMap?.dispose();
      [floorTex, clusterTex, floorGeo, floorMat, curbMat].forEach((x) =>
        x.dispose(),
      );
      renderer.dispose();
    },
  };
}
