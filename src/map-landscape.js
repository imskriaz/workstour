import * as T from "three";
import { clamp } from "../core/math.js";
import { H, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { TRUCK, truckFleet } from "../shared/traffic.js";
import { campusOverview, campusWorld, cutawayBase } from "./campus-world.js";
import { regionalGround } from "./map-terrain.js";
import { disposeGroup } from "./render-kit.js";

// The most time one frame gives to building campuses (ms).
const PLOT_TURN = 6;
const DETAIL = { enter: 1.55, leave: 1.95, margin: 32, limit: 2 };

function parcel({ bounds: { x0, x1, z0, z1 }, origin }) {
  return [origin.x + x0, origin.z + z0, x1 - x0, z1 - z0];
}

function overlaps(a, b, margin = 0) {
  return (
    a[0] <= b[0] + b[2] + margin &&
    a[0] + a[2] >= b[0] - margin &&
    a[1] <= b[1] + b[3] + margin &&
    a[1] + a[3] >= b[1] - margin
  );
}

function distantTraffic(root) {
  const count = (PUBLIC_CAMPUSES.length + 1) * TRUCK.count;
  function bodies(palette) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ roughness: 0.75 }),
      count,
    );
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.userData.owned = true;
    mesh.frustumCulled = false;
    const color = new T.Color();
    for (let i = 0; i < count; i++)
      mesh.setColorAt(i, color.set(palette[i % TRUCK.count]));
    root.add(mesh);
    return mesh;
  }
  const cab = bodies(["#477178", "#a59057", "#87968a"]);
  const cargo = bodies(["#8b6250", "#aeb2a4", "#597068"]);
  const pose = new T.Object3D();
  return (plots, live, dt) => {
    let n = 0;
    for (const plot of plots.values()) {
      const { origin } = plot.site;
      for (const drive of plot.fleet) {
        drive.step(dt);
        const { x, z, heading } = drive.pose;
        pose.rotation.y = heading;
        for (const [mesh, width, height, length, offset] of [
          [cab, TRUCK.width * 0.8, TRUCK.height * 0.8, 2, -1.58],
          [cargo, TRUCK.width * 0.8, TRUCK.height, TRUCK.length - 2, 1.03],
        ]) {
          pose.position.set(
            origin.x + x + Math.sin(heading) * offset,
            height / 2,
            origin.z + z + Math.cos(heading) * offset,
          );
          if (live.has(plot)) pose.scale.setScalar(0);
          else pose.scale.set(width, height, length);
          pose.updateMatrix();
          mesh.setMatrixAt(n, pose.matrix);
        }
        n++;
      }
    }
    cab.count = cargo.count = n;
    cab.instanceMatrix.needsUpdate = cargo.instanceMatrix.needsUpdate = true;
  };
}

export function createMapLandscape(
  scene,
  { trucks = true, fetchFloor, onChange = () => {} } = {},
) {
  const root = new T.Group();
  root.name = "Works Tour regional landscape";
  scene.add(root);
  const plots = new Map();
  const live = new Map();
  const nobody = { x: 1e5, y: 0, z: 1e5, seated: true };
  let time = 0,
    detailed = false;
  let cutaway,
    repaint = false;

  function addPlot(slug) {
    const site = siteOf(slug),
      group = new T.Group(),
      overview = new T.Group();
    group.name = site.name;
    group.position.set(site.origin.x, 0, site.origin.z);
    root.add(group);
    group.add(overview);
    campusOverview(overview, site);
    plots.set(slug, {
      site,
      box: parcel(site),
      group,
      overview,
      fleet:
        trucks && site.loop ? truckFleet(site.loop, TRUCK.cruise * time) : [],
    });
  }

  regionalGround(root, PUBLIC_CAMPUSES.map(parcel));
  // The campuses are built a few at a time, one short turn in each frame, and
  // the one being looked at first.
  const waiting = new Set(PUBLIC_CAMPUSES.map(({ slug }) => slug));
  function addWaiting(focus, near) {
    if (!waiting.size) return false;
    const began = performance.now(),
      order = [...waiting].sort((a, b) =>
        a === focus ? -1 : b === focus ? 1 : near(a) - near(b),
      );
    for (const slug of order) {
      waiting.delete(slug);
      addPlot(slug);
      if (performance.now() - began > PLOT_TURN) break;
    }
    onChange();
    return true;
  }
  const moveTraffic = trucks ? distantTraffic(root) : () => {};

  function dropCutaway() {
    if (!cutaway) return false;
    cutaway.controller.abort();
    cutaway.people?.dispose();
    cutaway.inner?.dispose();
    if (cutaway.group) disposeGroup(cutaway.group);
    live.get(cutaway.plot)?.cutaway();
    cutaway = null;
    return true;
  }

  async function openCutaway(plot, building, floor) {
    const controller = new AbortController();
    const state = { plot, floor, controller, status: "loading" };
    cutaway = state;
    const current = () => cutaway === state && live.has(plot);
    let inner, people;
    try {
      const detail = await fetchFloor(floor.id, controller.signal);
      if (!current()) return;
      if (detail?.id !== floor.id || detail.division !== building.id)
        throw Error("The floor model does not match the selected floor");
      const [{ createInterior }, { createFloorPeople }] = await Promise.all([
        import("./machines.js"),
        import("./floor-people.js"),
      ]);
      if (!current()) return;
      inner = await createInterior(detail, {
        isCurrent: current,
        cutaway: true,
        onSound() {},
      });
      if (!current()) {
        inner?.dispose();
        return;
      }
      if (!inner) throw Error("The floor model has no interior");
      inner.group.position.set(building.x, floor.level * H, building.z);
      people = createFloorPeople(
        inner.group,
        detail,
        inner.stations,
        inner.boxes,
      );
      const group = new T.Group();
      cutawayBase(group, building, floor.level);
      group.add(inner.group);
      plot.group.add(group);
      live.get(plot).cutaway(building.id, floor.level);
      Object.assign(state, { inner, people, group, status: "ready" });
      repaint = true;
    } catch {
      people?.dispose();
      inner?.dispose();
      if (!current()) return;
      state.status = "unavailable";
    }
    onChange();
  }

  return {
    get cutaway() {
      return cutaway?.inner ? cutaway.floor.id : undefined;
    },
    get floorStatus() {
      return cutaway?.status;
    },
    retryCutaway() {
      if (cutaway?.status !== "unavailable") return;
      dropCutaway();
      onChange();
    },
    update(mpp, box, focus, dt = 0, selection) {
      let changed = repaint;
      repaint = false;
      if (focus === "park" && !plots.has(focus)) {
        addPlot(focus);
        changed = true;
      }
      detailed = mpp < (detailed ? DETAIL.leave : DETAIL.enter);
      const x = box[0] + box[2] / 2,
        z = box[1] + box[3] / 2;
      changed =
        addWaiting(focus, (slug) => {
          const { origin } = PUBLIC_CAMPUSES.find((c) => c.slug === slug);
          return Math.hypot(origin.x - x, origin.z - z);
        }) || changed;
      const distance = ({ box: [x0, z0, w, h] }) =>
        Math.hypot(x0 + w / 2 - x, z0 + h / 2 - z);
      const selected =
        selection?.campus?.slug === focus ? plots.get(focus) : undefined;
      const floor = selected?.site.floor(selection?.floor?.id);
      const building = floor && selected.site.building(floor.division);
      const showFloor =
        fetchFloor && building && building.id === selection?.building?.id;
      const wanted = detailed
        ? [...plots.values()]
            .filter(
              (p) =>
                (overlaps(p.box, box, DETAIL.margin) ||
                  (showFloor && p === selected)) &&
                (p.site.slug !== "park" || focus === "park"),
            )
            .sort((a, b) =>
              a.site.slug === focus
                ? -1
                : b.site.slug === focus
                  ? 1
                  : distance(a) - distance(b),
            )
            .slice(0, DETAIL.limit)
        : [];
      if (
        cutaway &&
        (!showFloor ||
          floor.id !== cutaway.floor.id ||
          !wanted.includes(selected))
      )
        changed = dropCutaway() || changed;
      for (const [plot, world] of live)
        if (!wanted.includes(plot)) {
          world.dispose();
          live.delete(plot);
          plot.overview.visible = true;
          changed = true;
        }
      if (focus !== "park" && plots.has("park")) {
        disposeGroup(plots.get("park").group);
        plots.delete("park");
        changed = true;
      }
      for (const plot of wanted)
        if (!live.has(plot)) {
          const world = campusWorld(plot.group, plot.site, [], {
            aerial: true,
            aerialTime: time,
            trucks,
          });
          plot.overview.visible = false;
          live.set(plot, world);
          changed = true;
        }
      const elapsed = clamp(dt, 0, 0.1);
      const shadowFrame = Math.floor(time * 5);
      time += elapsed;
      for (const world of live.values()) world.update(elapsed, time, nobody);
      moveTraffic(plots, live, elapsed);
      if (showFloor && live.has(selected) && !cutaway)
        void openCutaway(selected, building, floor);
      if (cutaway?.inner) {
        cutaway.inner.step(elapsed);
        cutaway.people.step(elapsed, time);
      }
      return changed || (live.size > 0 && Math.floor(time * 5) !== shadowFrame);
    },
    dispose() {
      dropCutaway();
      for (const world of live.values()) world.dispose();
      live.clear();
      plots.clear();
      disposeGroup(root);
    },
  };
}
