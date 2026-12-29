import * as T from "three";
import { FloorSector } from "../src/sector.js";
import { createFloorPeople } from "../src/floor-people.js";
import { FLOORS, H } from "../shared/campus.js";
import { isSewingHead } from "../shared/station-forms.js";
import { daylight } from "../src/daylight.js";
import { disposeKit } from "../src/render-kit.js";

export async function inspect() {
  const canvas = document.querySelector("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(1120, 700);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1.6, 0.06, 70);
  scene.add(new T.HemisphereLight(0xf2f4ef, 0x818875, 2.5));
  const sun = new T.DirectionalLight(0xfff0d1, 2);
  sun.position.set(8, 10, 6);
  scene.add(sun);
  const lighting = daylight(scene, renderer);
  lighting.indoors(true);
  const sectors = new FloorSector(
    scene,
    FLOORS.map((f) => f.id),
    { ping() {} },
    async (id) => {
      const response = await fetch("/api/floors/" + id);
      if (!response.ok) throw Error("Floor response " + response.status);
      return response.json();
    },
    createFloorPeople,
  );
  const results = [],
    photos = [];
  try {
    for (const id of [1, 9, 17, 22, 28, 34, 35, 37, 43, 57, 60, 64]) {
      const floor = FLOORS[id - 1];
      await sectors.load(floor);
      const { inner, people, d } = sectors.active;
      inner.group.visible = true;
      const actors = [];
      inner.group.traverse((o) => {
        if (o.userData.contact) actors.push(o);
      });
      const deadline = performance.now() + 20000;
      while (
        actors.some((o) => !o.userData.modelReady) &&
        performance.now() < deadline
      )
        await new Promise((resolve) => setTimeout(resolve, 30));
      if (actors.some((o) => !o.userData.modelReady))
        throw Error(floor.code + " character load failed");
      const sewing = inner.stations.filter((u) => isSewingHead(u.spec.key));
      if (
        actors.filter(
          (o) => o.userData.seated && o.userData.contact.job === "operator",
        ).length !== sewing.length
      )
        throw Error(floor.code + " unattended sewing head");
      const sampled = actors.map((actor) => ({
        actor,
        labels: new Set(),
        left: [],
        right: [],
      }));
      const visitor = { x: d.x, y: floor.level * H, z: d.z + 9.3 };
      camera.position.set(d.x, floor.level * H + 1.65, d.z + 9.3);
      camera.lookAt(d.x - 6, floor.level * H + 1.24, d.z - 1);
      let feedFrames = 0,
        stoppedFrames = 0;
      for (let frame = 0; frame < 540; frame++) {
        inner.step(1 / 30);
        people.step(1 / 30, frame / 30, visitor);
        if (frame % 15) continue;
        for (const sample of sampled) {
          const target = sample.actor.userData.workTargets;
          sample.labels.add(sample.actor.userData.activity);
          sample.left.push(target.left.toArray());
          sample.right.push(target.right.toArray());
        }
        feedFrames += sewing.filter((u) => u.state.running).length;
        stoppedFrames += sewing.filter((u) => !u.state.running).length;
        renderer.render(scene, camera);
        if ([1, 17, 34, 43, 57].includes(id) && [90, 165].includes(frame))
          photos.push({
            name: floor.code + "-work-" + frame,
            image: canvas.toDataURL("image/jpeg", 0.87),
          });
        if (id === 34 && frame === 165) {
          camera.position.set(d.x - 8.5, floor.level * H + 1.45, d.z + 7.8);
          camera.lookAt(d.x - 7.25, floor.level * H + 0.95, d.z + 6.35);
          renderer.render(scene, camera);
          photos.push({
            name: "F34-operator-close",
            image: canvas.toDataURL("image/jpeg", 0.9),
          });
          camera.position.set(d.x, floor.level * H + 1.65, d.z + 9.3);
          camera.lookAt(d.x - 6, floor.level * H + 1.24, d.z - 1);
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      const workers = sampled.map(({ actor, labels, left, right }) => {
        const span = (points) =>
          Math.max(
            ...points.map((p) =>
              Math.hypot(...p.map((v, i) => v - points[0][i])),
            ),
          );
        if (
          !left.flat().every(Number.isFinite) ||
          !right.flat().every(Number.isFinite)
        )
          throw Error(floor.code + " invalid pose");
        if (labels.size < 2)
          throw Error(floor.code + " worker never changes assignment stage");
        const contacts = ["Left", "Right"].map((side) => {
          const bone = actor.getObjectByName(side + "Hand"),
            at = actor.worldToLocal(bone.getWorldPosition(new T.Vector3()));
          return {
            side,
            at: at.toArray(),
            target: actor.userData.workTargets[side.toLowerCase()].toArray(),
          };
        });
        return {
          name: actor.name,
          stages: [...labels],
          leftTravel: span(left),
          rightTravel: span(right),
          contacts,
        };
      });
      if (sewing.length && (!feedFrames || !stoppedFrames))
        throw Error(floor.code + " lacks intermittent feed");
      const station = sewing[0];
      if (station) {
        station.actions.powerOff.userData.use();
        for (let frame = 0; frame < 300; frame++) {
          inner.step(1 / 30);
          people.step(1 / 30, 18 + frame / 30, visitor);
        }
        if (station.state.running)
          throw Error(floor.code + " restarted with power off");
        station.actions.powerOn.userData.use();
        let resumed = false;
        for (let frame = 0; frame < 600; frame++) {
          inner.step(1 / 30);
          people.step(1 / 30, 28 + frame / 30, visitor);
          resumed ||= station.state.running;
        }
        if (!resumed) throw Error(floor.code + " operator failed to resume");
      }
      results.push({
        floor: floor.code,
        installed: inner.stations.length,
        workers,
        feedFrames,
        stoppedFrames,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      });
      sectors.drop();
      renderer.render(scene, camera);
    }
    return { results, photos };
  } finally {
    sectors.dispose();
    lighting.dispose();
    disposeKit();
    renderer.dispose();
  }
}
