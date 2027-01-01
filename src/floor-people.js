import { Group } from "three";
import { makeBody } from "./people.js";
import { aabb, inside } from "../shared/traversal.js";
import { floorRoom, jobName } from "../shared/workspaces.js";
import {
  floorDuty,
  crewAppearance,
  floorUniform,
  workBench,
  SEWING_CYCLE_SECONDS,
  SEWING_FEED_START,
  SEWING_FEED_END,
} from "./staff-work.js";
import { isSewingHead } from "../shared/station-forms.js";
import { cardFor } from "../core/identity.js";
import { lineCrewPosts } from "../shared/line-crew.js";

export function floorWorkerBox(x, y, z, seated) {
  const height = seated ? 1.27 : 1.65;
  return aabb(x, y + height / 2, z, 0.51, height, 0.46);
}

// `cards` is the park's colour table, when the server has set its own.
export function createFloorPeople(
  group,
  floor,
  stations,
  boxes = [],
  cards = undefined,
) {
  const crew = new Group(),
    benches = new Group(),
    workers = [],
    furniture = [];
  crew.name = "Floor crew";
  group.add(crew, benches);
  function assign(x, z, yaw, st, task, job, contactIndex = st.source ?? 0) {
    const seated = task === "sewing" || task === "desk",
      role =
        job === "crew" && st.assignment
          ? st.assignment.name
          : jobName(floor, job, job === "crew" ? contactIndex : 0);
    const index = workers.length;
    const person = makeBody(crew, {
      ...crewAppearance(floor, job, index),
      card: cardFor({ job, badge: st.card }, cards).colour,
      task,
      offset: index * 0.73,
      uniform: floorUniform(floor, index),
    });
    const title = st.spec?.title || st.title;
    person.group.name = role + " · " + title;
    person.group.position.set(x, 0.036, z);
    person.group.rotation.y = yaw;
    person.group.userData.contact = {
      floor: floor.id,
      job,
      index: contactIndex,
      name: role,
      site: title,
      badge: st.card,
    };
    person.group.userData.seated = seated;
    const station = workBench(benches, x, z, yaw, task, floor.id + index);
    if (!seated && task !== "reader") {
      const sx = Math.abs(Math.sin(yaw)),
        cz = Math.abs(Math.cos(yaw));
      furniture.push(
        aabb(
          x - 0.4 * Math.sin(yaw),
          0.46,
          z - 0.4 * Math.cos(yaw),
          0.79 * cz + 0.37 * sx,
          0.92,
          0.79 * sx + 0.37 * cz,
        ),
      );
    }
    const worker = {
      person,
      st,
      station,
      task,
      time: (index * 1.82) % 7,
      elapsed: 0,
      layered: false,
    };
    person.group.userData.workTargets = station.update(worker.time);
    workers.push(worker);
  }
  const free = (x, z) =>
    Math.abs(x) > 2.94 &&
    Math.abs(x) < 21.1 &&
    z > -11.9 &&
    z < 9.53 &&
    !boxes.some((b) => inside(x, z, b, 0.3)) &&
    !furniture.some((b) => inside(x, z, b, 0.32)) &&
    workers.every(
      (w) =>
        Math.hypot(
          w.person.group.position.x - x,
          w.person.group.position.z - z,
        ) > 0.85,
    );
  function sideJob(st, task, job) {
    const b = st.footprint,
      centerZ = (b.z0 + b.z1) / 2,
      gap = task === "reader" ? 0.55 : 0.83;
    // Keep the manufacturer's control face free. Helpers handle off-machine
    // stock on a trolley alongside the enclosure, clear of the bale carriage.
    const inner = st.x < 0 ? 1 : -1;
    for (const side of [inner, -inner]) {
      const x = side === 1 ? b.x1 + gap : b.x0 - gap,
        yaw = (side * Math.PI) / 2;
      for (const z of [centerZ - 0.2, centerZ + 0.46, b.z0 + 0.24, b.z1 - 0.28])
        if (free(x, z) && Math.abs(x - 0.4 * Math.sin(yaw)) > 2.62) {
          assign(x, z, yaw, st, task, job);
          return true;
        }
    }
    return false;
  }
  const room = floorRoom(floor.template);
  const ownRoom = !["jute-grading", "line"].includes(floor.programme);
  if (room && ownRoom && !floor.fitOut)
    assign(
      room.x + 0.23,
      room.z + 0.49,
      0,
      { title: room.name },
      "desk",
      "desk",
    );
  // The floor's security guard is not placed here: he stands outside its
  // door, where he checks the pass (floor-door-guard.js).
  if (floor.fitOut) {
    for (const [index, post] of floor.fitOut.crew.entries()) {
      const station = stations.find(
        (item) => item.spec.fitKey === post.station,
      );
      assign(
        post.x,
        post.z,
        post.yaw,
        { ...station, card: post.card },
        "reader",
        "crew",
        index,
      );
    }
  } else if (floor.programme === "line") {
    // The register's crew at their work along the line.
    for (const post of lineCrewPosts(floor))
      assign(
        post.x,
        post.z,
        post.yaw,
        {
          // At a machine, its name; otherwise their own section of a shared
          // shed, as a jobber names where they work.
          title:
            post.assignment?.meetingPoint ??
            post.machine ??
            floor.bands?.find((b) => b.id === floor.crew[post.index]?.section)
              ?.name ??
            floor.name,
          assignment: post.assignment,
          state: { running: true },
          card: post.card,
        },
        // No mill stands a work bench beside each machine.
        "reader",
        "crew",
        post.index,
      );
  } else if (floor.programme === "jute-grading") {
    for (const st of stations) {
      // The grader works at the outer end, leaving the visitor's sample and meter in view.
      const side = Math.sign(st.x);
      assign(
        st.x + side * 1.6,
        st.z - 0.24,
        (side * Math.PI) / 2,
        st,
        "reader",
        "operator",
      );
      for (const [i, z] of [-3, -7].entries())
        assign(
          st.x * 2,
          z,
          Math.PI / 2,
          st,
          "bale",
          "helper",
          st.source * 2 + i,
        );
    }
    assign(-12, 0, 0, { title: "Stack grading desk" }, "desk", "desk");
    assign(12, 6, 0, { title: "Grading floor" }, "reader", "cleaner");
  } else {
    const primary = stations.filter((s) => !s.repeat);
    const preferred =
      primary.find((s) => s.spec.key === "bales" || s.spec.key === "ticket") ||
      primary[0];
    const candidates = [preferred, ...primary.filter((s) => s !== preferred)];
    candidates.some((s) => sideJob(s, floorDuty(floor), "helper"));
    let floorReaders = 0;
    for (const st of stations) {
      if (isSewingHead(st.spec.key)) {
        // Every installed sewing head has its own operator. The reference
        // machine remains interactive while the assigned operator works at the
        // actual treadle and returns to the next panel after each seam.
        assign(st.x - 0.27, st.z + 0.72, 0, st, "sewing", "operator");
      } else if (
        !st.repeat &&
        floorReaders < 2 &&
        ["powered", "sample"].includes(st.spec.type)
      ) {
        if (floor.template === 43 && st.source === 1) continue;
        if (sideJob(st, "reader", "operator")) floorReaders++;
      }
    }
  }
  if (!workers.length)
    throw Error(floor.code + " has no accessible work position");
  return {
    step(dt, elapsed, player) {
      if (!group.visible) return;
      for (const w of workers) {
        const g = w.person.group,
          at = g.position;
        if (!w.layered && g.userData.modelReady) {
          g.traverse((o) => o.layers.enable(1));
          w.layered = true;
        }
        const dist = player
          ? Math.hypot(
              player.x - group.position.x - at.x,
              player.y - group.position.y,
              player.z - group.position.z - at.z,
            )
          : 0;
        g.visible = dist < 46;
        w.station.root.visible = g.visible;
        if (!g.visible) continue;
        w.person.setDetail(dist);
        const attending =
          g.userData.talking || g.userData.waitUntil > performance.now();
        const s = w.st.state,
          sewing = w.task === "sewing";
        if (sewing) s.operatorDelay = Math.max(0, (s.operatorDelay || 0) - dt);
        const held =
          sewing &&
          (!s.power ||
            s.open ||
            s.locked ||
            s.isolated ||
            s.trip ||
            s.editing ||
            s.operatorDelay > 0);
        if (sewing && (attending || held) && s.operatorCycle && s.running) {
          s.running = false;
          w.interrupted = true;
        }
        if (!attending && !held) {
          w.time += dt;
          const piece = Math.floor(w.time / SEWING_CYCLE_SECONDS),
            phase = w.time / SEWING_CYCLE_SECONDS - piece;
          if (
            sewing &&
            !s.running &&
            phase >= SEWING_FEED_START &&
            phase < SEWING_FEED_END &&
            (piece !== w.lastPiece || w.interrupted)
          ) {
            w.st.actions.pedal?.userData.use({ operator: true });
            if (s.running) {
              w.lastPiece = piece;
              w.interrupted = false;
              s.operatorCycle = true;
              s.seamTime = (SEWING_FEED_END - phase) * SEWING_CYCLE_SECONDS;
            }
          }
        }
        w.elapsed += dt;
        const interval = dist > 20 ? 0.28 : dist > 10 ? 0.11 : 0.042;
        if (w.elapsed < interval) continue;
        g.userData.idleStation = held || attending;
        g.userData.workTargets = w.station.update(
          w.time,
          g.userData.idleStation,
        );
        g.userData.activity = g.userData.workTargets.label;
        g.userData.pedalling = w.task === "sewing" && w.st.state.running;
        w.person.setMotion(0, 0, false, w.elapsed);
        w.elapsed = 0;
      }
    },
    allBoxes() {
      const result = [];
      for (const { person } of workers) {
        const g = person.group,
          at = g.position,
          x = group.position.x + at.x,
          z = group.position.z + at.z;
        result.push(floorWorkerBox(x, group.position.y, z, g.userData.seated));
      }
      for (const b of furniture) {
        const gx = group.position.x,
          gz = group.position.z,
          gy = group.position.y;
        result.push({
          x0: gx + b.x0,
          x1: gx + b.x1,
          y0: gy + b.y0,
          y1: gy + b.y1,
          z0: gz + b.z0,
          z1: gz + b.z1,
        });
      }
      return result;
    },
    boxes(p) {
      const result = [];
      for (const { person } of workers) {
        const g = person.group,
          at = g.position,
          x = group.position.x + at.x,
          z = group.position.z + at.z;
        if (Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4)
          result.push(
            floorWorkerBox(x, group.position.y, z, g.userData.seated),
          );
      }
      for (const b of furniture) {
        const gx = group.position.x,
          gz = group.position.z,
          gy = group.position.y;
        if (
          p.x > gx + b.x0 - 2 &&
          p.x < gx + b.x1 + 2 &&
          p.z > gz + b.z0 - 2 &&
          p.z < gz + b.z1 + 2
        )
          result.push({
            x0: gx + b.x0,
            x1: gx + b.x1,
            y0: gy + b.y0,
            y1: gy + b.y1,
            z0: gz + b.z0,
            z1: gz + b.z1,
          });
      }
      return result;
    },
    dispose() {
      for (const w of workers) {
        w.person.dispose();
        w.station.dispose();
      }
      workers.length = 0;
      crew.removeFromParent();
      benches.removeFromParent();
    },
  };
}
