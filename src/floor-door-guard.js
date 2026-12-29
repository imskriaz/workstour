import {
  DOOR_GUARD,
  TIME_EPSILON,
  sweep,
  clearRoute,
  registerStation,
  withdraw,
  advanceReview,
} from "./guard-station.js";
import { makeBody } from "./people.js";
import { blocked } from "../shared/traversal.js";
import { FLOOR_GUARD } from "../shared/workspaces.js";
import { boxesMeet } from "../core/boxes.js";
import { checkFloorPresentation } from "../core/floor-entry-register.js";
import { cardFor } from "../core/identity.js";
import { angleDelta, clamp } from "../core/math.js";
import { guardRadioDuty } from "./guard-radio-duty.js";
import { floorPassCheck } from "./floor-pass-check.js";

export { DOOR_GUARD };
const ARRIVAL_EPSILON = 1e-4;

// One guard stands at the door of whichever floor the visitor is near. Every
// floor's guard is the same body placed at that floor's door, so a campus of
// many floors costs one figure. He checks the pass the visitor taps on the
// door's reader: the reader's answer is his answer, so the guard and the
// door can never disagree about who may go in.
export function floorDoorGuard(
  root,
  doors,
  { cards, boxes = [], floorRegister, radios = new Map() } = {},
) {
  const posts = [...doors.values()].map((r) => {
    const post = place(r, DOOR_GUARD.post),
      station = floorRegister?.has(r.f.id) ? registerStation(r, post) : null,
      controller = station ? radios.get(r.f.id) : null;
    return {
      r,
      post,
      block: place(r, DOOR_GUARD.block),
      station,
      controller,
      radio: controller
        ? guardRadioDuty(r, station.standingZ, controller)
        : null,
    };
  });
  // Fail early and by name: a guard post must be clear of the building.
  for (const { r, post, station, radio } of posts) {
    const body = sweep(post);
    if (boxes.some((b) => boxesMeet(body, b)))
      throw Error(r.f.code + " has no clear place for its door guard");
    if (
      station &&
      !clearRoute(boxes, [post, station.side, station.stance].filter(Boolean))
    )
      throw Error(r.f.code + " has no clear route to its floor register");
    if (radio && !clearRoute(boxes, [post, radio.stance]))
      throw Error(r.f.code + " has no clear route to its guard radio");
  }
  if (!posts.length) return null;
  const person = makeBody(root, {
    variant: 0,
    helmet: false,
    uniform: 1,
    postUniforms: posts.some(({ r }) => Boolean(r.f.doorPost?.guardUniform)),
    card: cardFor({ job: "guard" }, cards).colour,
    task: posts.some(({ radio }) => radio) ? "guard-radio" : "reader",
  });
  const { group } = person,
    g = group.position,
    data = group.userData,
    passCheck = floorPassCheck(group);
  group.visible = false;
  let at = null,
    turnedAway = 0,
    distance = 0,
    idleFor = 0,
    checks = 0,
    reviews = 0,
    duty = "post",
    queue = [],
    reviewTime = null,
    paused = false,
    lastRow;
  const attending = () => data.talking || data.waitUntil > performance.now();
  const availableAt = (entry) =>
    at === entry &&
    group.visible &&
    data.modelReady &&
    !paused &&
    !attending() &&
    duty === "post" &&
    !queue.length &&
    turnedAway === 0 &&
    !entry.radio?.stage;
  for (const entry of posts) {
    if (!entry.radio) continue;
    entry.controller.request = () => {
      if (!availableAt(entry)) return false;
      passCheck.clear();
      entry.radio.start();
      return true;
    };
  }
  const stopRegister = posts.some((entry) => entry.station)
    ? floorRegister.listen((floor) => {
        if (!at?.station || floor !== at.r.f.id) return;
        const row = floorRegister.rows(floor).at(-1);
        if (!row || row === lastRow) return;
        lastRow = row;
        passCheck.clear();
        at.radio?.interrupt();
        if (row.status === "Inside" || row.status === "Left") queue.push(row);
        if (row.status === "Interrupted") {
          if (queue[0]?.pass === row.pass) {
            reviewTime = null;
            if (duty !== "refusal") duty = "return";
            if (!at.station.side) clearWork();
          }
          queue = queue.filter(({ pass }) => pass !== row.pass);
        }
      })
    : null;
  // The floor's entry log, kept by the guard: each card he saw read at his
  // door, the floor, whether it was let in, and when (the park's clock).
  const log = [];
  function place(r, spot) {
    return { x: r.d.x + spot.x, y: r.y, z: r.d.z + spot.z };
  }
  function nearest(p) {
    let best = null,
      gap = DOOR_GUARD.reach;
    for (const entry of posts) {
      if (Math.abs(p.y - entry.r.y) > DOOR_GUARD.storey) continue;
      const d = Math.hypot(p.x - entry.post.x, p.z - entry.post.z);
      if (d < gap) {
        gap = d;
        best = entry;
      }
    }
    return best;
  }
  function stand(entry) {
    passCheck.clear();
    at?.radio?.reset();
    clearWork(true);
    at = entry;
    turnedAway = 0;
    idleFor = 0;
    duty = "post";
    queue = [];
    lastRow = undefined;
    reviewTime = null;
    delete data.guardTurning;
    delete data.radioPose;
    person.setPostUniform(entry?.r.f.doorPost?.guardUniform);
    if (!entry) return;
    const { post, r } = entry;
    g.set(post.x, post.y, post.z);
    group.name = FLOOR_GUARD + " · " + r.f.code;
    data.contact = {
      floor: r.f.id,
      job: "guard",
      index: 0,
      name: FLOOR_GUARD,
      site: r.f.code + " door",
    };
  }
  function turn(yaw, dt) {
    const diff = angleDelta(group.rotation.y, yaw);
    group.rotation.y += diff * Math.min(1, dt * 7);
    return Math.abs(diff) <= 0.045;
  }
  function atSpot(spot) {
    return Math.hypot(g.x - spot.x, g.z - spot.z) <= ARRIVAL_EPSILON;
  }
  function walk(goal, p, dt, aisle = false) {
    const dx = goal.x - g.x,
      dz = goal.z - g.z,
      left = Math.hypot(dx, dz);
    if (left <= ARRIVAL_EPSILON) return 0;
    const move = Math.min(left, DOOR_GUARD.pace * dt),
      next = { x: g.x + (dx * move) / left, z: g.z + (dz * move) / left };
    if (at.station) {
      const path = sweep(g, next);
      if (
        blocked(p, [path]) ||
        (at.station.side && boxes.some((box) => boxesMeet(path, box)))
      )
        return 0;
    }
    const travelYaw = Math.atan2(-dx, -dz);
    if (aisle) {
      // Settle the stride before changing heading near the desk and chair.
      if (Math.abs(angleDelta(group.rotation.y, travelYaw)) > 0.045) {
        if (idleFor >= DOOR_GUARD.review.seat.settle) turn(travelYaw, dt);
        return 0;
      }
    } else turn(left > 0.05 ? travelYaw : Math.atan2(g.x - p.x, g.z - p.z), dt);
    g.x = next.x;
    g.z = next.z;
    return move;
  }
  function clearWork(discard = false) {
    const { targets, pen } = at?.station ?? {};
    if (targets) {
      if (discard || data.workTargets) pen?.reset(discard);
      targets.reviewWeight = 0;
      if (targets.seatWeight != null) targets.seatWeight = 0;
    }
    delete data.workTargets;
  }
  function stepReview(station, dt) {
    const { duration } = DOOR_GUARD.review;
    if (reviewTime === null) {
      duty = "review";
      reviewTime = 0;
      reviews++;
    } else if (reviewTime >= duration - TIME_EPSILON) {
      if (withdraw(station, dt)) {
        queue.shift();
        reviewTime = null;
        duty = "return";
        clearWork();
        return;
      }
    } else reviewTime = advanceReview(station, queue[0], reviewTime, dt);
    data.workTargets = station.targets;
  }
  function leaveStation(goal, p, dt) {
    const side = at.station?.side;
    return side && g.x < side.x - ARRIVAL_EPSILON
      ? walk(side, p, dt, true)
      : walk(goal, p, dt);
  }
  return {
    group,
    // The reader at this door has answered; the guard acts on that answer.
    checked(r, granted, presentation = null) {
      const entry = posts.find((e) => e.r === r);
      if (!entry) return false;
      passCheck.clear();
      const acknowledged = Boolean(
        granted === true &&
          presentation &&
          r.reader &&
          entry.station &&
          availableAt(entry) &&
          atSpot(entry.post) &&
          checkFloorPresentation(
            floorRegister.presentation(r.f.id),
            presentation,
          ),
      );
      if (at !== entry) stand(entry);
      entry.radio?.interrupt();
      if (acknowledged) passCheck.start(r.reader);
      checks++;
      log.push({
        floor: r.f.code,
        granted,
        at: +(performance.now() / 1000).toFixed(1),
        ...(acknowledged && { passChecked: true }),
      });
      if (log.length > 50) log.shift();
      turnedAway = granted ? 0 : DOOR_GUARD.hold;
      if (granted && duty === "refusal") duty = "return";
      else if (!granted) {
        duty = "refusal";
        if (reviewTime !== null) queue.shift();
        reviewTime = null;
        if (!entry.station?.side) clearWork();
      }
      return acknowledged;
    },
    step(dt, p, aerial, parkPaused = false) {
      paused = parkPaused;
      const entry = aerial ? null : nearest(p);
      if (entry !== at) stand(entry);
      group.visible = Boolean(entry);
      if (!entry) return;
      const { radio, station } = entry;
      let move = 0;
      const visitorYaw = Math.atan2(g.x - p.x, g.z - p.z),
        withVisitor = station && attending(),
        inAisle = station?.side && g.x < station.side.x - ARRIVAL_EPSILON;
      if (
        passCheck.stage &&
        (!availableAt(entry) || !floorRegister.has(entry.r.f.id))
      )
        passCheck.clear();
      if (radio?.stage && withVisitor) radio.interrupt();
      if (station && (paused || dt <= 0)) return;
      if (radio?.stage) {
        radio.step(
          dt,
          (stance) => {
            if (atSpot(stance)) {
              if (!turn(Math.PI, dt)) return "moving";
              group.rotation.y = Math.PI;
              return "arrived";
            }
            move = walk(stance, p, dt);
            return move > 0 ? "moving" : "blocked";
          },
          () => {
            if (!withVisitor) move = walk(entry.post, p, dt);
            if (move === 0) turn(visitorYaw, dt);
            return atSpot(entry.post);
          },
        );
        if (radio.pose) data.radioPose = radio.pose;
        else delete data.radioPose;
      } else if (dt > 0) {
        const reviewing = queue.length && duty !== "return" && turnedAway === 0;
        if ((withVisitor || !reviewing) && !withdraw(station, dt)) {
          data.workTargets = station.targets;
        } else if (withVisitor) {
          clearWork();
          if (!inAisle || idleFor >= DOOR_GUARD.review.seat.settle)
            turn(visitorYaw, dt);
        } else if (turnedAway > 0) {
          clearWork();
          turnedAway = Math.max(0, turnedAway - dt);
          if (turnedAway === 0) duty = "return";
          else {
            move = leaveStation(entry.block, p, dt);
            if (move === 0 && !inAisle) turn(visitorYaw, dt);
          }
        } else if (reviewing) {
          const { stance, side } = station;
          if (!atSpot(stance)) {
            duty = "approach";
            const aligning = side && Math.abs(g.z - side.z) > ARRIVAL_EPSILON;
            move = walk(
              aligning ? side : stance,
              p,
              dt,
              Boolean(side && !aligning),
            );
          } else if (
            (!side || idleFor >= DOOR_GUARD.review.seat.settle) &&
            turn(Math.PI, dt)
          ) {
            group.rotation.y = Math.PI;
            stepReview(station, dt);
          }
        } else if (passCheck.stage) {
          passCheck.step(dt, visitorYaw, turn);
        } else {
          clearWork();
          duty = atSpot(entry.post) ? "post" : "return";
          move = leaveStation(entry.post, p, dt);
          if (move === 0 && !inAisle) turn(visitorYaw, dt);
        }
      }
      distance += move;
      idleFor = move > 0 ? 0 : idleFor + dt;
      if (station?.pen) {
        const blend = dt / DOOR_GUARD.review.seat.settle;
        data.guardTurning = clamp(
          (data.guardTurning ?? 0) +
            (inAisle || duty === "approach" ? blend : -blend),
          0,
          1,
        );
      }
      person.setDetail(Math.hypot(p.x - g.x, p.z - g.z));
      person.setMotion(distance * 4.7, move > 0 ? move / dt : 0, false, dt);
      radio?.move(group);
      station?.pen?.move(group);
    },
    // His body is in the way like anyone else's.
    box(p) {
      if (!group.visible) return null;
      if (Math.hypot(p.x - g.x, p.z - g.z) > 6) return null;
      return sweep(g);
    },
    state: () =>
      at && {
        floor: at.r.f.id,
        code: at.r.f.code,
        visible: group.visible,
        turningAway: turnedAway > 0,
        duty,
        radio: at.radio?.stage ?? null,
        passCheck: passCheck.stage,
        reviews,
        x: g.x,
        y: g.y,
        z: g.z,
        checks,
        log: log.slice(-10),
      },
    dispose() {
      stopRegister?.();
      stand(null);
      for (const { controller } of posts)
        if (controller) controller.request = null;
      person.dispose();
    },
  };
}
