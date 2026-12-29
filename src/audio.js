import { H } from "../shared/campus.js";
import { soundOf } from "../core/machine-kinds.js";

// Loop signatures use a shaft tone, a mechanical impulse and filtered air noise.
// These are listening cues for the simulation, not measured plant recordings.
const sound = {
  fan: [70, 0.13, 0.01, 0.2],
  spindle: [144, 0.26, 0.04, 0.19],
  loom: [62, 0.13, 6, 0.31],
  needle: [105, 0.11, 14, 0.17],
  rotor: [93, 0.23, 1, 0.16],
  drum: [42, 0.26, 2, 0.11],
  pump: [59, 0.26, 0.2, 0.16],
  water: [47, 0.06, 1, 0.36],
  drive: [81, 0.19, 3, 0.13],
  press: [64, 0.12, 2, 0.24],
};
function makeLoop(ctx, [pitch, tone, pulses, noise]) {
  // An integral number of rotations gives a seamless three-second loop.
  const seconds = 3,
    rate = 22050,
    buffer = ctx.createBuffer(1, seconds * rate, rate);
  const values = buffer.getChannelData(0);
  let seed = 9173,
    low = 0;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const t = i / rate,
      a = t * 2 * Math.PI * pitch;
    const pulse = Math.exp(
      -18 * (((t * Math.round(pulses * seconds)) / seconds) % 1),
    );
    const white = seed / 2147483648 - 1;
    low += 0.18 * (white - low);
    values[i] =
      tone * (Math.sin(a) + 0.32 * Math.sin(2 * a)) +
      noise * low +
      (pulses >= 1 ? pulse * (0.41 * low + 0.12 * Math.sin(a * 3)) : 0);
  }
  return buffer;
}
function position(node, x, y, z) {
  if (node.positionX) {
    node.positionX.value = x;
    node.positionY.value = y;
    node.positionZ.value = z;
  } else node.setPosition(x, y, z);
}
export class WorksAudio {
  ctx = null;
  buffers = new Map();
  voices = new Map();
  // The site being heard: its buildings place the outdoor ventilation hum.
  constructor(site) {
    this.site = site;
  }
  start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!this.ctx) {
      this.ctx = new Audio();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }
  voice({ id, profile, x, y, z }, gain, cutoff) {
    const c = this.ctx;
    let v = this.voices.get(id);
    if (!v) {
      if (!this.buffers.has(profile))
        this.buffers.set(profile, makeLoop(c, sound[profile]));
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        level = c.createGain(),
        pan = c.createPanner();
      src.buffer = this.buffers.get(profile);
      src.loop = true;
      filter.type = "lowpass";
      filter.Q.value = 0.5;
      level.gain.value = 0;
      pan.panningModel = "equalpower";
      pan.refDistance = 3.5;
      position(pan, x, y, z);
      src.connect(filter).connect(level).connect(pan).connect(this.master);
      src.start(0, Math.abs(x + z) % src.buffer.duration);
      v = { src, filter, level, pan };
      this.voices.set(id, v);
    }
    v.level.gain.setTargetAtTime(gain, c.currentTime, 0.09);
    v.filter.frequency.setTargetAtTime(cutoff, c.currentTime, 0.12);
  }
  release(id, v) {
    this.voices.delete(id);
    const t = this.ctx.currentTime;
    v.level.gain.setTargetAtTime(0, t, 0.035);
    v.src.onended = () => {
      for (const node of Object.values(v)) node.disconnect();
    };
    v.src.stop(t + 0.16);
  }
  update(p, active, interior, aperture) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const l = c.listener;
    position(l, p.x, p.y + 1.61, p.z);
    if (l.forwardX) {
      l.forwardX.value = -Math.sin(p.yaw);
      l.forwardZ.value = -Math.cos(p.yaw);
    } else l.setOrientation(-Math.sin(p.yaw), 0, -Math.cos(p.yaw), 0, 1, 0);
    const sources = [];
    if (active) {
      const { d, f, inner } = active;
      inner.stations.forEach(({ state, spec, id, group }) => {
        if (!state.running) return;
        sources.push({
          id: f.code + "/" + id,
          profile: soundOf(spec.key, f.group),
          x: d.x + group.position.x,
          y: f.level * H + 1.1,
          z: d.z + group.position.z,
        });
      });
    }
    // Keep ventilation audible in labs and idle halls. Outdoors use the nearest
    // building, including when the player is on a road outside its footprint.
    const near =
      active?.d ||
      this.site.buildings.reduce((a, b) =>
        Math.hypot(p.x - a.x, p.z - a.z) < Math.hypot(p.x - b.x, p.z - b.z)
          ? a
          : b,
      );
    const vent = {
      id: "air/" + near.code + "/" + (active?.f.level ?? 0),
      profile: "fan",
      x: near.x + 5,
      y: (active?.f.level || 0) * H + 3.4,
      z: near.z + 9,
    };
    const distance = (s) => Math.hypot(p.x - s.x, p.y + 1.61 - s.y, p.z - s.z);
    sources.sort((a, b) => distance(a) - distance(b));
    const audible = sources.slice(0, 3).concat(vent);
    const ids = new Set(audible.map((s) => s.id));
    for (const [id, v] of this.voices) if (!ids.has(id)) this.release(id, v);
    for (const source of audible) {
      const clear = interior ? 1 : aperture;
      this.voice(
        source,
        (source === vent ? 0.2 : 0.74) * (0.26 + 0.74 * clear),
        280 + 4100 * clear,
      );
    }
  }
  ping(kind, x, y, z) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const o = c.createOscillator(),
      g = c.createGain(),
      p = c.createPanner();
    const t = c.currentTime,
      duration = kind === "deny" ? 0.16 : 0.1;
    o.type = kind === "deny" ? "triangle" : "sine";
    o.frequency.setValueAtTime(
      kind === "deny" ? 162 : kind === "door" ? 286 : 545,
      t,
    );
    o.frequency.exponentialRampToValueAtTime(
      kind === "deny" ? 82 : 160,
      t + duration,
    );
    position(p, x, y, z);
    p.refDistance = 2;
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(p).connect(this.master);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
      p.disconnect();
    };
    o.start(t);
    o.stop(t + duration);
  }
  dispose() {
    for (const [id, v] of this.voices) this.release(id, v);
    this.buffers.clear();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
