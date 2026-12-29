// The other visitors as the park draws them: each one's own figure with a
// name tag, their car when they drive one, and a speech bubble over them for
// a while after they say something or make an emote. Reports come four
// times a second; between them a figure is carried on at its last speed and
// eased toward where that puts it, so it neither stutters nor jumps.
import * as T from "three";
import { makeBody } from "./people.js";
import { bodyOf, cleanAvatar } from "../core/identity.js";
import { cartModel } from "./cart-model.js";
import { disposeGroup } from "./render-kit.js";
import { TOGETHER } from "../shared/presence.js";

const FONT = "'Segoe UI', Arial, sans-serif";
// A status shown as a dot on the name tag, as games show it.
const STATUS_DOT = { available: null, away: "#c9a227", busy: "#d0453c" };

// Name tags and bubbles keep one size on the screen at any distance, as
// games draw them: widths in the view's height at one metre (a 70° view is
// 1.4 high there), so a tag is about 4 % of the screen's height. Each hangs
// from its anchor: the tag sits on it, the bubble a little above the tag.
const ON_SCREEN = Object.freeze({ tag: 0.21, bubble: 0.46, bubbleLift: -0.35 });

function sprite(canvas, width, lift = 0) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      depthWrite: false,
      transparent: true,
      sizeAttenuation: false,
    }),
  );
  s.center.set(0.5, lift);
  s.scale.set(width, (width * canvas.height) / canvas.width, 1);
  s.raycast = () => {};
  s.layers.enable(1);
  return s;
}

// The name over a visitor: their pass colour, their name, a ring when they
// share this visitor's group, and a dot when they are away or busy.
function nameTag({ name, card, group, status }) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext("2d");
  c.fillStyle = "rgba(14, 26, 31, 0.84)";
  c.beginPath();
  c.roundRect(2, 8, 252, 48, 22);
  c.fill();
  if (group) {
    c.strokeStyle = "#7fd3a8";
    c.lineWidth = 4;
    c.stroke();
  }
  c.fillStyle = card ?? "#2f9e6e";
  c.beginPath();
  c.arc(30, 32, 10, 0, Math.PI * 2);
  c.fill();
  const dot = STATUS_DOT[status];
  if (dot) {
    c.fillStyle = dot;
    c.beginPath();
    c.arc(38, 40, 6, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#f4f6ef";
  c.font = `600 26px ${FONT}`;
  c.textBaseline = "middle";
  c.fillText(name.slice(0, 16), 50, 33);
  return sprite(canvas, ON_SCREEN.tag);
}

// Words wrapped to at most two lines, or one emote, in a bubble with a tail.
function bubble({ text, glyph }) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const c = canvas.getContext("2d");
  const lines = [];
  if (glyph) lines.push(glyph);
  else {
    c.font = `500 30px ${FONT}`;
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? line + " " + word : word;
      if (c.measureText(next).width > 440 && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if (lines.length > 2) lines.splice(2, Infinity, lines[1] + "…");
  }
  const font = glyph ? `64px ${FONT}` : `500 30px ${FONT}`;
  c.font = font;
  const width = Math.min(
      480,
      Math.max(...lines.map((l) => c.measureText(l).width)) + 44,
    ),
    height = glyph ? 96 : 24 + lines.length * 38,
    left = (512 - width) / 2;
  c.fillStyle = "rgba(250, 251, 246, 0.95)";
  c.strokeStyle = "rgba(20, 50, 48, 0.35)";
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(left, 4, width, height, 22);
  c.moveTo(244, height + 3);
  c.lineTo(256, height + 22);
  c.lineTo(268, height + 3);
  c.fill();
  c.stroke();
  c.fillStyle = "#183634";
  c.textAlign = "center";
  c.textBaseline = "middle";
  lines.forEach((l, i) =>
    c.fillText(l, 256, glyph ? 4 + height / 2 : 4 + 12 + 19 + i * 38),
  );
  return sprite(canvas, ON_SCREEN.bubble, ON_SCREEN.bubbleLift);
}

export function createFigures(scene, { hooks }) {
  const others = new Map();

  function figure(report) {
    const seated = Boolean(report.driving || report.riding);
    const person = makeBody(scene, {
      ...bodyOf(cleanAvatar(report.avatar), report.card ?? undefined),
      task: seated ? "desk" : null,
    });
    person.group.userData.visitor = { name: report.name, onFoot: !seated };
    person.group.name = "Visitor · " + report.name;
    return { person, seated };
  }
  // The tag is drawn again only when what it shows changes.
  function tagOf(entry) {
    const { report, person, seated } = entry,
      look = [report.card, report.group, report.status].join();
    if (entry.look === look) return;
    if (entry.tag) {
      person.group.remove(entry.tag);
      entry.tag.material.map.dispose();
      entry.tag.material.dispose();
    }
    entry.tag = nameTag(report);
    entry.tag.position.y = TOGETHER.tagHeight - (seated ? 0.5 : 0);
    person.group.add(entry.tag);
    entry.look = look;
  }
  function carOf(entry, on) {
    if (on && !entry.car) {
      entry.car = new T.Group();
      entry.car.name = entry.report.name + "'s car";
      cartModel(entry.car);
      entry.car.traverse((o) => o.layers.enable(1));
      // Selecting the car is selecting its driver.
      entry.car.userData.visitor = { name: entry.report.name };
      scene.add(entry.car);
    }
    if (!on && entry.car) {
      disposeGroup(entry.car);
      entry.car = null;
    }
  }
  function unsay(entry) {
    if (!entry.bubble) return;
    entry.person.group.remove(entry.bubble);
    entry.bubble.material.map.dispose();
    entry.bubble.material.dispose();
    entry.bubble = null;
  }
  function forget(name) {
    const entry = others.get(name);
    if (!entry) return;
    unsay(entry);
    entry.person.dispose();
    carOf(entry, false);
    others.delete(name);
  }
  // A speed from two reports, ignoring a jump no walker or cart could make.
  function drift(distance, seconds) {
    const speed = distance / seconds;
    return Math.abs(speed) > TOGETHER.fastest ? 0 : speed;
  }
  function update(people) {
    const seen = new Set();
    for (const report of people) {
      seen.add(report.name);
      let entry = others.get(report.name);
      const seated = Boolean(report.driving || report.riding);
      if (entry && entry.seated !== seated) {
        forget(report.name);
        entry = null;
      }
      if (!entry) {
        entry = { ...figure(report), report, shown: { ...report } };
        others.set(report.name, entry);
      }
      // When the report was made, on this page's clock: the server says how
      // old it already was when it sent it.
      const heard = performance.now() / 1000 - (report.age ?? 0),
        gap = heard - (entry.heard ?? heard),
        before = entry.report;
      if (gap > 0.05 && before !== report)
        entry.velocity = {
          x: drift(report.x - before.x, gap),
          z: drift(report.z - before.z, gap),
          carX:
            report.car && before.car
              ? drift(report.car.x - before.car.x, gap)
              : 0,
          carZ:
            report.car && before.car
              ? drift(report.car.z - before.car.z, gap)
              : 0,
        };
      entry.heard = heard;
      entry.report = report;
      tagOf(entry);
      carOf(entry, Boolean(report.driving && report.car));
    }
    for (const name of [...others.keys()]) if (!seen.has(name)) forget(name);
  }
  // A figure and its car eased toward where the latest report, carried on
  // at its speed for as long as it has been, puts them now.
  function ease(entry, dt) {
    const k = 1 - Math.exp(-TOGETHER.smoothing * dt),
      { shown, report } = entry,
      v = entry.velocity,
      ahead = v
        ? Math.min(performance.now() / 1000 - entry.heard, TOGETHER.ahead)
        : 0,
      target = {
        x: report.x + (v?.x ?? 0) * ahead,
        y: report.y,
        z: report.z + (v?.z ?? 0) * ahead,
      };
    for (const key of ["x", "y", "z"])
      shown[key] += (target[key] - shown[key]) * k;
    shown.yaw += turn(report.yaw, shown.yaw) * k;
    if (report.car) {
      shown.car ??= { ...report.car };
      const car = {
        x: report.car.x + (v?.carX ?? 0) * ahead,
        y: report.car.y ?? 0,
        z: report.car.z + (v?.carZ ?? 0) * ahead,
      };
      for (const key of ["x", "y", "z"])
        shown.car[key] += (car[key] - (shown.car[key] ?? 0)) * k;
      shown.car.heading += turn(report.car.heading, shown.car.heading) * k;
    }
  }
  const turn = (to, from) =>
    Math.atan2(Math.sin(to - from), Math.cos(to - from));
  function place(entry, dt, p) {
    ease(entry, dt);
    const { shown, person, car } = entry,
      g = person.group;
    // Inside a floor with its door shut the view draws only layer 1, the
    // floor and the people in it; another visitor there is one of them.
    // Their model arrives after the figure is made, as the visitor's own does.
    if (!entry.layered && g.userData.modelReady) {
      g.traverse((o) => o.layers.enable(1));
      entry.layered = true;
    }
    if (car && shown.car) {
      car.position.set(shown.car.x, shown.car.y || 0, shown.car.z);
      car.rotation.y = shown.car.heading;
      // The cart this visitor rides in now stands where theirs does.
      car.visible = !hooks.ownCartAt(shown.car);
    }
    g.position.set(
      shown.x,
      shown.y - (entry.seated ? TOGETHER.seat.lift - TOGETHER.seat.hips : 0),
      shown.z,
    );
    // A figure faces its own -z, as the visitor's view does at the same yaw.
    g.rotation.y = shown.yaw;
    // A figure the view is inside of is not drawn, as games fade a player
    // the camera passes through; its name tag stays.
    const distance = Math.hypot(p.x - shown.x, p.z - shown.z);
    for (const child of g.children)
      if (child !== entry.tag && child !== entry.bubble)
        child.visible = distance > TOGETHER.tooClose;
    person.setDetail(distance);
    entry.phase = (entry.phase ?? 0) + entry.report.speed * dt * 4.45;
    person.setMotion(
      entry.phase,
      entry.report.speed,
      entry.report.speed > 2.2,
      dt,
    );
    // A bubble stays a while, then fades.
    if (entry.bubble) {
      const left = entry.bubbleUntil - performance.now() / 1000;
      if (left <= 0) unsay(entry);
      else entry.bubble.material.opacity = Math.min(1, left / 0.6);
    }
  }
  return {
    others,
    update,
    step(dt, p) {
      for (const entry of others.values()) place(entry, dt, p);
    },
    // Words or an emote over a visitor's head, if they are drawn here.
    say(name, content) {
      const entry = others.get(name);
      if (!entry) return false;
      unsay(entry);
      entry.bubble = bubble(content);
      entry.bubble.position.y = TOGETHER.tagHeight - (entry.seated ? 0.5 : 0);
      entry.person.group.add(entry.bubble);
      entry.bubbleUntil = performance.now() / 1000 + TOGETHER.bubbleSeconds;
      return true;
    },
    state: () =>
      [...others.values()].map((e) => ({
        name: e.report.name,
        x: +e.shown.x.toFixed(2),
        z: +e.shown.z.toFixed(2),
        car: e.shown.car && {
          x: +e.shown.car.x.toFixed(2),
          z: +e.shown.car.z.toFixed(2),
        },
        seated: e.seated,
        bubble: Boolean(e.bubble),
      })),
    dispose() {
      for (const name of [...others.keys()]) forget(name);
    },
  };
}
