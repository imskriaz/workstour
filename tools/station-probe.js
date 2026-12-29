// Bundled only into Playwright's intercepted audit document; never shipped in dist.
// Loads one floor, finds a station by its machine kind and photographs it
// before and after it has run for a while, so an audit can see it and see
// it move.
import * as T from "three";
import { FloorSector } from "../src/sector.js";
import { FLOORS, H } from "../shared/campus.js";
import { daylight } from "../src/daylight.js";

export async function look(floorId, key, seconds = 1.5) {
  const canvas = document.querySelector("canvas"),
    r = new T.WebGLRenderer({ canvas, antialias: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(
      55,
      canvas.width / canvas.height,
      0.06,
      65,
    );
  r.toneMapping = T.ACESFilmicToneMapping;
  daylight(scene, r).indoors(true);
  const sun = new T.DirectionalLight(0xffefd2, 1.7);
  sun.position.set(4, 9, 6);
  scene.add(new T.HemisphereLight(0xf2f6fd, 0xa19f91, 1.5), sun);
  const f = FLOORS[floorId - 1],
    manager = new FloorSector(
      scene,
      FLOORS.map((v) => v.id),
      { ping() {} },
      async (id) => (await fetch(`/api/floors/${id}`)).json(),
    );
  if (!(await manager.load(f))) throw Error("Load denied " + f.code);
  const { inner, d } = manager.active;
  inner.group.visible = true;
  inner.step(1 / 60, 1);
  const station = inner.stations.find((s) => s.spec.key === key);
  if (!station) throw Error(`${f.code} has no ${key} station`);
  const box = station.footprint,
    x = d.x + (box.x0 + box.x1) / 2,
    y = f.level * H + box.y1 * 0.47,
    z = d.z + (box.z0 + box.z1) / 2,
    span = Math.max(2, box.x1 - box.x0, box.y1 * 0.95, box.z1 - box.z0);
  const photo = (side) => {
    camera.position.set(
      x + side * span * 0.62,
      y + 0.55 + span * 0.2,
      z + span * 0.95,
    );
    camera.lookAt(x, y, z);
    r.render(scene, camera);
    return canvas.toDataURL("image/jpeg", 0.86);
  };
  const before = photo(1);
  for (let i = 0; i < seconds * 60; i++) inner.step(1 / 60, 1);
  const after = photo(1),
    other = photo(-1);
  // The machine is worked from its own stop and start buttons.
  const press = (name) => station.actions[name]?.userData.use({});
  const run = (time) => {
    for (let i = 0; i < time * 60; i++) inner.step(1 / 60, 1);
  };
  press("stop");
  run(3);
  const stopped = !station.state.running;
  press("start");
  run(3);
  const restarted = station.state.running;
  const report = {
    floor: f.code,
    title: station.spec.title,
    type: station.spec.type,
    running: station.state.running,
    size: {
      width: +(box.x1 - box.x0).toFixed(2),
      depth: +(box.z1 - box.z0).toFixed(2),
      height: +box.y1.toFixed(2),
    },
    moved: before !== after,
    controls: Object.keys(station.actions),
    stopped,
    restarted,
    before,
    after,
    other,
  };
  manager.drop();
  return report;
}
