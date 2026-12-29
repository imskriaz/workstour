// Bundled only into Playwright's intercepted audit document; never shipped in dist.
import * as T from "three";
import { checkPanels } from "./panel-check.js";
import { FloorSector } from "../src/sector.js";
import { createFloorPeople } from "../src/floor-people.js";
import { FLOORS, H } from "../shared/campus.js";
import { disposeKit } from "../src/render-kit.js";
import { daylight } from "../src/daylight.js";
export async function sweep() {
  const canvas = document.querySelector("canvas"),
    r = new T.WebGLRenderer({ canvas, antialias: false }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1.6, 0.06, 65),
    grants = FLOORS.map((f) => f.id);
  r.toneMapping = T.ACESFilmicToneMapping;
  const illumination = daylight(scene, r);
  illumination.indoors(true);
  const sun = new T.DirectionalLight(0xffefd2, 1.7);
  sun.position.set(4, 9, 6);
  scene.add(new T.HemisphereLight(0xf2f6fd, 0xa19f91, 1.5), sun);
  const manager = new FloorSector(scene, grants, { ping() {} }, async (id) => {
    const res = await fetch(`/api/floors/${id}`);
    if (!res.ok) throw Error(`Sector response ${id}: ${res.status}`);
    return res.json();
  });
  let maxCalls = 0,
    maxTriangles = 0,
    maxTextures = 0,
    maxGeometries = 0;
  const recovered = [],
    times = [],
    floors = [];
  let stationChecks = 0,
    installedChecks = 0,
    floorGuards = 0;
  const photos = [],
    controls = [];
  const photo = () => {
    r.render(scene, camera);
    return canvas.toDataURL("image/jpeg", 0.8);
  };
  try {
    for (const f of [...FLOORS, FLOORS[0], FLOORS[63], FLOORS[0]]) {
      const begin = performance.now();
      if (!(await manager.load(f))) throw Error("Load denied " + f.id);
      const { inner, d } = manager.active;
      inner.group.visible = true;
      inner.step(1 / 60, 1);
      // A production hall's machines belong to its building, so its floor
      // brings no stations or colliders of its own.
      const line = inner.programme === "line";
      if (!inner.targets.length || (!line && !inner.worldBoxes.length))
        throw Error("Empty sector " + f.id);
      camera.position.set(d.x, f.level * H + 1.62, d.z + 12.45);
      camera.lookAt(d.x - 3.8, f.level * H + 1.2, d.z);
      r.render(scene, camera);
      times.push(performance.now() - begin);
      maxCalls = Math.max(maxCalls, r.info.render.calls);
      maxTriangles = Math.max(maxTriangles, r.info.render.triangles);
      maxTextures = Math.max(maxTextures, r.info.memory.textures);
      maxGeometries = Math.max(maxGeometries, r.info.memory.geometries);
      // The park holds one floor of every template, and its stations are the
      // ones STATION_ROWS lists, so its floors are checked in detail; every
      // other floor is loaded, drawn and unloaded.
      const detailed =
        f.campus === FLOORS[0].campus && !line && !floors.includes(f.code);
      if (detailed) {
        const box = inner.stations[0].footprint;
        const x = d.x + (box.x0 + box.x1) / 2,
          y = f.level * H + box.y1 * 0.47,
          z = d.z + (box.z0 + box.z1) / 2;
        const span = Math.max(
          2,
          box.x1 - box.x0,
          box.y1 * 0.95,
          box.z1 - box.z0,
        );
        camera.position.set(
          x + span * 0.5,
          y + 0.7 + span * 0.3,
          z + span * 0.91,
        );
        camera.lookAt(x, y, z);
        photos.push({
          floor: f.code,
          division: f.division,
          title: f.name,
          station: inner.stations[0].spec.title,
          image: photo(),
        });
        for (const [id, key, caption] of [
          [34, "cp18", "Lockstitch head with CP-18 controls"],
          [43, "presets", "Washer-extractor program selector"],
        ]) {
          if (f.id !== id) continue;
          // Equipment that stands on the floor has no controls of its own.
          const panel = inner.stations.find((u) => u.actions?.[key])?.actions[
            key
          ];
          if (!panel) throw Error("Missing reference panel " + f.code);
          const target = panel.getWorldPosition(new T.Vector3());
          camera.position.copy(
            panel.localToWorld(
              new T.Vector3(
                0.002,
                0.008,
                panel.geometry.parameters.width * 0.71,
              ),
            ),
          );
          camera.lookAt(target);
          controls.push({ floor: f.code, caption, image: photo() });
        }
        installedChecks += checkPanels(inner, f);
        stationChecks += inner.stations.filter((s) => !s.repeat).length;
        // Every floor's security guard stands outside its door, where he checks
        // the pass (src/floor-door-guard.js), so none is placed inside. The
        // crew are placed as the engine places them, counted, and removed.
        const people = createFloorPeople(
          inner.group,
          f,
          inner.stations,
          inner.boxes,
        );
        let guards = 0;
        inner.group.traverse((o) => {
          if (o.userData.contact?.job === "guard") guards++;
        });
        people.dispose();
        if (guards !== 0)
          throw Error(`${f.code} has a security guard inside, not at its door`);
        floorGuards++;
      }
      floors.push(f.code);
      manager.drop();
      r.render(scene, camera);
      recovered.push([r.info.memory.geometries, r.info.memory.textures]);
      if (f.id % 7 === 0) await new Promise((res) => setTimeout(res, 0));
    }
    const tail = recovered.slice(-8);
    if (!tail.every((v) => v[0] === tail[0][0] && v[1] === tail[0][1]))
      throw Error("GPU counts did not plateau after unload");
    times.sort((a, b) => a - b);
    return {
      count: new Set(floors).size,
      detailed: floorGuards,
      loads: floors.length,
      stationChecks,
      floorGuards,
      installedChecks,
      photos,
      controls,
      maxCalls,
      maxTriangles,
      maxTextures,
      maxGeometries,
      afterUnload: tail[0],
      coldLoadMedianMs: times[Math.floor(times.length * 0.5)],
      coldLoadP95Ms: times[Math.floor(times.length * 0.95)],
      scope:
        "floor-only render, includes HTTP/build/renderer submission; counts not bytes or GPU completion time",
    };
  } finally {
    manager.dispose();
    illumination.dispose();
    disposeKit();
    r.dispose();
  }
}
