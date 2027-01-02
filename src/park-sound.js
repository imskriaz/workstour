import { H } from "../shared/campus.js";
import { clamp } from "../core/math.js";
import { nearestOnRiver } from "../shared/river.js";
import { parkRiver } from "../core/park-region.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectCode } from "../core/codes.js";
import { soundForMachine, soundKind } from "../core/sound-kinds.js";
import { fillSoundSamples, seededRandom } from "./sound-synth.js";

const KEY = "works-tour-volume",
  DEFAULT_VOLUME = 0.32,
  MAX_VOICES = 12;
const ratio = (v) => (Number.isFinite(v) ? clamp(v, 0, 3) : 1);
const unit = (v) => clamp(v, 0, 1);
function readVolume() {
  try {
    const stored = globalThis.localStorage?.getItem(KEY);
    if (stored == null || !stored.trim()) return DEFAULT_VOLUME;
    const n = Number(stored);
    return Number.isFinite(n) ? unit(n) : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}
let sharedVolume = readVolume(),
  previous = sharedVolume || DEFAULT_VOLUME;
const listeners = new Set();
export const getSharedVolume = () => sharedVolume;
export function setSharedVolume(value) {
  if (!Number.isFinite(value)) return sharedVolume;
  const next = unit(value);
  if (next === sharedVolume) return next;
  sharedVolume = next;
  if (next) previous = next;
  try {
    globalThis.localStorage?.setItem(KEY, String(next));
  } catch {
    /* Storage is optional. */
  }
  for (const fn of [...listeners]) {
    try {
      fn(next);
    } catch {
      /* Keep other controls in sync. */
    }
  }
  return next;
}
export function onVolumeChange(fn) {
  if (typeof fn !== "function") throw TypeError("Expected a volume listener");
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// A page has one lazily opened output. Other contexts can be injected by a host.
// Count fading voices and events against the same budget until onended.
let pageContext;
const pools = new WeakMap();
function limits({ maxVoices = "auto", enabled = true, reverb = "auto" } = {}) {
  if (
    maxVoices !== "auto" &&
    (!Number.isInteger(maxVoices) || maxVoices < 3 || maxVoices > MAX_VOICES)
  )
    throw RangeError("sound.maxVoices must be auto or 3.." + MAX_VOICES);
  if (typeof enabled !== "boolean" || ![true, false, "auto"].includes(reverb))
    throw Error("Invalid sound.enabled or sound.reverb");
  const device = globalThis.navigator;
  const small = device?.hardwareConcurrency <= 4 || device?.deviceMemory <= 4;
  return {
    max: maxVoices === "auto" ? (small ? 5 : MAX_VOICES) : maxVoices,
    small,
    enabled,
    reverb: reverb === "auto" ? !small : reverb,
  };
}
function smooth(param, value, t, seconds = 0.04) {
  param.setTargetAtTime(value, t, seconds);
}
function open(owner) {
  if (owner.disposed || !owner.config.enabled) return null;
  const Audio =
    globalThis.AudioContext ??
    globalThis.webkitAudioContext ??
    globalThis.window?.AudioContext ??
    globalThis.window?.webkitAudioContext;
  if (!owner.context && !Audio && !pageContext) return null;
  const ctx = owner.context ?? (pageContext ??= new Audio());
  if (ctx.state === "closed") return null;
  if (ctx.state === "suspended") ctx.resume()?.catch(() => {});
  if (owner.pool) return owner.pool;
  let pool = pools.get(ctx);
  if (!pool) {
    const master = ctx.createGain();
    master.gain.value = sharedVolume;
    // Soft saturation bounds even coincident full-scale events on both channels.
    const limiter = ctx.createWaveShaper();
    limiter.curve = Float32Array.from(
      { length: 2049 },
      (_, i) => 0.94 * Math.tanh(i / 1024 - 1),
    );
    master.connect(limiter).connect(ctx.destination);
    const unsubscribe = onVolumeChange((v) =>
      smooth(master.gain, v, ctx.currentTime, 0.012),
    );
    pool = {
      ctx,
      master,
      limiter,
      unsubscribe,
      active: new Set(),
      buffers: new Map(),
      owners: new Set(),
      pending: new Set(),
      serial: 0,
    };
    pools.set(ctx, pool);
  }
  pool.owners.add(owner);
  owner.pool = pool;
  owner.bus = ctx.createGain();
  owner.bus.connect(pool.master);
  return pool;
}
function cleanup(owner) {
  const pool = owner.pool;
  if (!pool || !owner.disposed || owner.live.size) return;
  owner.bus.disconnect();
  owner.roomFx?.disconnect();
  owner.roomGain?.disconnect();
  pool.owners.delete(owner);
  owner.pool = null;
  if (pool.owners.size) return;
  pool.unsubscribe();
  pool.buffers.clear();
  pool.master.disconnect();
  pool.limiter.disconnect();
  pools.delete(pool.ctx);
  if (pageContext === pool.ctx) {
    pageContext = null;
    pool.ctx.close()?.catch(() => {});
  }
}
function client(options) {
  return {
    config: limits(options),
    context: options.context,
    live: new Set(),
    pool: null,
    disposed: false,
  };
}
function hash(id) {
  let value = 9173;
  for (const ch of id) value = (Math.imul(value, 31) + ch.charCodeAt(0)) | 0;
  return value;
}
function buffer(owner, s, layer, variant) {
  const { buffers, ctx } = owner.pool;
  const sr = Math.min(ctx.sampleRate, owner.config.small ? 16000 : 24000);
  const seconds =
    s.duration ||
    (layer === "texture"
      ? 3.731
      : s.character === "birds"
        ? 8.7
        : owner.config.small
          ? 2.3
          : 3.2);
  const n = Math.round(seconds * sr);
  const key = [s.id, n, sr, layer, variant].join("/");
  if (buffers.has(key)) {
    const found = buffers.get(key);
    buffers.delete(key);
    buffers.set(key, found);
    return found;
  }
  const result = ctx.createBuffer(1, n, sr);
  const samples = result.getChannelData(0);
  fillSoundSamples(samples, s, { sampleRate: sr, layer, seed: hash(key) });
  if (layer === "bed") {
    // A small unison spread gives the other heads independent phases while
    // retaining exactly one buffer source, regardless of hall size.
    const copy = samples.slice();
    for (let i = 0; i < n; i++) {
      const delay = sr * (0.049 + 0.002 * Math.sin((2 * Math.PI * i) / n));
      const read = (offset) => {
        const a = Math.floor(offset),
          mix = offset - a;
        return (1 - mix) * copy[(i + a) % n] + mix * copy[(i + a + 1) % n];
      };
      samples[i] = 0.43 * copy[i] + 0.31 * read(delay) + 0.26 * read(3 * delay);
    }
  }
  if (buffers.size >= owner.config.max * 3)
    buffers.delete(buffers.keys().next().value);
  buffers.set(key, result);
  return result;
}
function locate(node, { x = 0, y = 0, z = 0 }) {
  if (node.positionX) {
    node.positionX.value = x;
    node.positionY.value = y;
    node.positionZ.value = z;
  } else node.setPosition(x, y, z);
}
function ramp(param, target, time, duration) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(time);
  else {
    const value = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(value, time);
  }
  param.linearRampToValueAtTime(target, time + duration);
}
function stop(v, quick = false) {
  if (!v || v.ending) return;
  v.ending = true;
  const now = v.owner.pool.ctx.currentTime;
  const duration = quick ? 0.045 : v.s.rundownSec;
  ramp(v.gain.gain, 0, now, duration);
  for (const { src } of v.layers) {
    if (!quick && !v.s.duration) ramp(src.playbackRate, 0.12, now, duration);
    src.stop(now + duration + 0.005);
  }
}
function dispose(owner) {
  owner.disposed = true;
  for (const v of owner.live) stop(v, true);
  cleanup(owner);
}
function tune(v, speed, gain, cutoff = 9500, point) {
  const now = v.owner.pool.ctx.currentTime;
  if (v.pan && point) locate(v.pan, point);
  if (speed !== v.speed) {
    for (const { src, correction } of v.layers)
      ramp(
        src.playbackRate,
        speed * correction,
        now,
        v.speed === undefined && !v.s.duration ? v.s.startupSec : 0.085,
      );
    v.speed = speed;
  }
  if (gain !== v.target) {
    ramp(
      v.gain.gain,
      gain,
      now,
      v.target === undefined ? (v.s.duration ? 0.004 : v.s.startupSec) : 0.12,
    );
    v.target = gain;
  }
  if (v.cutoff !== cutoff) {
    smooth(v.filter.frequency, cutoff, now);
    v.cutoff = cutoff;
  }
}
function budget(pool) {
  let cap = MAX_VOICES;
  for (const owner of pool.owners) cap = Math.min(cap, owner.config.max);
  return cap;
}
function spawn(owner, s, speed, gain, point, cutoff, detail = false) {
  const pool = owner.pool;
  if (!pool || !s || owner.disposed || speed <= 0 || sharedVolume === 0)
    return null;
  const { ctx, active } = pool;
  const slots = budget(pool) - active.size;
  if (slots < 1) return null;
  const filter = ctx.createBiquadFilter(),
    level = ctx.createGain(),
    pan = point ? ctx.createPanner() : null;
  filter.type = "lowpass";
  filter.Q.value = 0.52;
  level.gain.value = 0;
  filter.connect(level);
  if (pan) {
    pan.panningModel = "equalpower";
    // The distance law is already applied in the mix.
    pan.rolloffFactor = 0;
    level.connect(pan);
  }
  const output = pan ?? level;
  output.connect(owner.bus);
  if (owner.roomFx) output.connect(owner.roomFx);
  const v = { owner, s, pan, gain: level, filter, layers: [] };
  const serial = ++pool.serial;
  // Independent periods prevent the same air texture following every stroke.
  const separate =
    detail === true &&
    slots >= 2 &&
    !owner.config.small &&
    !s.duration &&
    s.tone > 0 &&
    s.noise > 0.1;
  // The principal buffer must be identical for a hall point and its viewer.
  for (const layer of separate
    ? ["mix", "texture"]
    : [detail === "bed" ? "bed" : "mix"]) {
    const src = ctx.createBufferSource();
    active.add(src);
    src.buffer = buffer(owner, s, layer, s.duration ? serial % 3 : 0);
    src.loop = !s.duration;
    const cycles = src.buffer.duration * s.rateHz;
    const correction =
      layer !== "texture" && !s.duration && s.tone > 0 && cycles >= 1
        ? cycles / Math.round(cycles)
        : 1;
    src.playbackRate.value = s.duration ? speed : 0.14 * speed;
    if (separate) {
      const trim = ctx.createGain();
      trim.gain.value = layer === "texture" ? s.noise * 0.38 : 1;
      src.connect(trim).connect(filter);
    } else src.connect(filter);
    v.layers.push({ src, correction });
    src.onended = () => {
      src.disconnect();
      active.delete(src);
      for (const resume of [...pool.pending]) resume();
      if (--v.remaining) return;
      for (const node of [level, filter, pan]) node?.disconnect();
      owner.live.delete(v);
      v.finished = true;
      cleanup(owner);
    };
  }
  v.remaining = v.layers.length;
  owner.live.add(v);
  tune(v, speed, gain, cutoff, point);
  for (const { src } of v.layers)
    src.start(
      ctx.currentTime,
      s.duration ? 0 : src.buffer.duration * ((serial * 0.618034) % 1),
    );
  return v;
}
function levelFor(s, d = 0) {
  // Compress the physical dynamic range before applying spherical spreading.
  return (0.46 * 10 ** ((s.levelDbA - 85) / 55)) / Math.max(1, d / s.distanceM);
}

export function createObjectSound({ kind, title = "", ...options } = {}) {
  const owner = client(options),
    s = soundForMachine(kind, title);
  const available = !!s && owner.config.enabled;
  let voice = null,
    speed = 1,
    requested = false;
  function stopVoice() {
    owner.pool?.pending.delete(play);
    stop(voice);
    voice = null;
  }
  function play() {
    if (
      !requested ||
      !speed ||
      !sharedVolume ||
      owner.disposed ||
      !owner.pool ||
      (voice && !voice.finished)
    )
      return;
    voice = spawn(owner, s, speed, levelFor(s), null, 9500, true);
    if (voice) owner.pool.pending.delete(play);
    else owner.pool.pending.add(play);
  }
  const off = available
    ? onVolumeChange((v) => (v ? play() : stopVoice()))
    : () => {};
  return {
    available,
    start() {
      if (!available || owner.disposed) return;
      requested = true;
      if (open(owner)) play();
    },
    stop() {
      requested = false;
      stopVoice();
    },
    setSpeed(value) {
      speed = ratio(value);
      if (!speed) stopVoice();
      else if (voice && !voice.finished) tune(voice, speed, voice.target);
      else play();
    },
    setVolume(value) {
      if (available && !owner.disposed) setSharedVolume(value);
    },
    dispose() {
      requested = false;
      off();
      owner.pool?.pending.delete(play);
      dispose(owner);
    },
  };
}

// A diffuse send per park. Sabine estimate from V and equivalent absorbing
// area. The dry viewer never feeds the room or shares the park's duck bus.
function room(
  owner,
  interior,
  {
    volumeM3 = 1200,
    finishAbsorption = 0.28,
    surfaceM2 = 6 * volumeM3 ** (2 / 3),
  },
) {
  if (!owner.config.reverb || !owner.pool) return;
  const { ctx } = owner.pool;
  if (!owner.roomFx) {
    owner.roomFx = ctx.createConvolver();
    owner.roomGain = ctx.createGain();
    owner.roomGain.gain.value = 0;
    owner.roomFx.connect(owner.roomGain).connect(owner.bus);
  }
  const decay = clamp(
    (0.161 * volumeM3) / (surfaceM2 * finishAbsorption),
    0.18,
    2.6,
  );
  if (interior && owner.decay !== decay) {
    const impulse = ctx.createBuffer(
      2,
      Math.round(ctx.sampleRate * decay),
      ctx.sampleRate,
    );
    const random = seededRandom(18);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = Math.round(0.012 * ctx.sampleRate); i < data.length; i++)
        data[i] = (2 * random() - 1) * Math.exp((-6.908 * i) / data.length);
    }
    owner.roomFx.buffer = impulse;
    owner.decay = decay;
  }
  smooth(
    owner.roomGain.gain,
    interior ? 0.068 * decay : 0,
    ctx.currentTime,
    0.15,
  );
}
const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
export function transmission(distanceM, openness = 1, wallCount = 0) {
  const clear = unit(openness) * 0.28 ** wallCount;
  return {
    gain: 0.09 + 0.91 * clear,
    cutoff: 340 + (9600 * clear) / (1 + distanceM / 28),
  };
}
// Intersect the direct sound ray with the same partitions and door leaves
// used by the floor. A ray through an open doorway incurs no wall penalty.
function roomPath(layout, building, doors, ear, source) {
  if (!layout?.partitions) return {};
  const x = ear.x - building.x,
    z = ear.z - building.z,
    dx = source.x - ear.x,
    dz = source.z - ear.z;
  function crosses(wall, isDoor = false) {
    const alongZ = isDoor || wall.depth > wall.width;
    const t = alongZ ? (wall.x - x) / dx : (wall.z - z) / dz;
    if (!(t > 0 && t < 1)) return false;
    return alongZ
      ? Math.abs(z + t * dz - wall.z) < (isDoor ? wall.width : wall.depth) / 2
      : Math.abs(x + t * dx - wall.x) < wall.width / 2;
  }
  let walls = 0,
    aperture = 1;
  for (const wall of layout.partitions) if (crosses(wall)) walls++;
  for (const [index, door] of (layout.roomDoors ?? []).entries())
    if (crosses(door, true)) aperture *= doors?.[index]?.open ?? 0;
  return { walls, aperture };
}
function machineSpeed(state, s, fallback) {
  if (state.rpm != null && s.speed.unit === "rpm")
    return ratio(state.rpm / s.speed.value);
  if (state.runningSpeed != null)
    return ratio(state.runningSpeed / s.speed.value);
  return ratio(state.speedRatio ?? state.cycleSpeed ?? state.speed ?? fallback);
}
const eventKeys = {
  door: "door",
  deny: "deny",
  turnstile: "turnstile",
  lift: "arrival",
};
export class WorksAudio {
  constructor(site, options = {}) {
    this.site = site;
    this.owner = client(options);
    this.voices = new Map();
    this.external = new Map();
    this.speed = 1;
    this.room = {};
    this.ear = { x: 0, y: 1.61, z: 0 };
    this.off = onVolumeChange((value) => {
      if (!value) for (const id of this.voices.keys()) this.release(id, true);
    });
  }
  get ctx() {
    return this.owner.pool?.ctx ?? null;
  }
  start() {
    open(this.owner);
  }
  setVolume(value) {
    return setSharedVolume(value);
  }
  setMuted(muted = true) {
    return setSharedVolume(muted ? 0 : previous);
  }
  setCycleSpeed(value) {
    this.speed = ratio(value);
  }
  talk(on = true) {
    this.talking = on;
    if (this.ctx)
      smooth(
        this.owner.bus.gain,
        on ? 0.3 : 1,
        this.ctx.currentTime,
        on ? 0.035 : 0.18,
      );
  }
  duck(on = true) {
    this.talk(on);
  }
  setRoom(roomData) {
    const {
      volumeM3 = 1200,
      finishAbsorption = 0.28,
      surfaceM2 = 6 * volumeM3 ** (2 / 3),
    } = roomData;
    if (
      ![volumeM3, surfaceM2, finishAbsorption].every(
        (v) => Number.isFinite(v) && v > 0,
      ) ||
      finishAbsorption > 1
    )
      throw RangeError("Invalid sound room dimensions or finish");
    this.room = { volumeM3, finishAbsorption, surfaceM2 };
  }
  release(id, quick = false) {
    stop(this.voices.get(id), quick);
    this.voices.delete(id);
  }
  voice(
    { id, profile, x, y, z, speed = 1, diffuse = false, bed = false },
    gain,
    cutoff,
  ) {
    const s = typeof profile === "string" ? soundKind(profile) : profile;
    if (!s || !this.owner.pool || !sharedVolume) return;
    const point = diffuse ? null : { x, y, z };
    let v = this.voices.get(id);
    if (v && v.s.id !== s.id) {
      this.release(id, true);
      v = null;
    }
    if (!v) {
      v = spawn(this.owner, s, speed, gain, point, cutoff, bed ? "bed" : false);
      if (v) this.voices.set(id, v);
    } else tune(v, speed, gain, cutoff, point);
  }
  // Continuous emitters persist until their owner reports speed zero.
  emit(id, key, x, y, z, speed, volume) {
    const profile = soundKind(key);
    if (!profile || profile.duration || !(speed > 0) || this.owner.disposed) {
      this.external.delete(id);
      this.release(id);
      return;
    }
    this.external.set(id, {
      id,
      profile,
      x,
      y,
      z,
      speed: ratio(speed),
      volume: unit(volume),
    });
  }
  vehicle(kind, x, y, z, speed = 1, id = kind) {
    this.emit(
      "vehicle/" + id,
      kind.startsWith("vehicle-") ? kind : "vehicle-" + kind,
      x,
      y,
      z,
      speed,
      1,
    );
  }
  place(kind, x, y, z, volume = 1, id = kind) {
    this.emit(
      "place/" + id,
      soundKind(kind) ? kind : "ambient-" + kind,
      x,
      y,
      z,
      volume ? 1 : 0,
      volume,
    );
  }
  lift(state, x, y, z, speed = 1, id = "cab") {
    if (state === "door" || state === "arrival") {
      this.event(state === "door" ? "lift-door" : "arrival", x, y, z);
      return;
    }
    this.emit("lift/" + id, "lift", x, y, z, state === "move" ? speed : 0, 1);
  }
  event(key, x, y, z, speed = 1) {
    const s = soundKind(key);
    if (!s?.duration || !this.ctx || this.ctx.state !== "running") return;
    const point = { x, y, z },
      d = distance(this.ear, point);
    spawn(
      this.owner,
      s,
      speed,
      levelFor(s, d) * 1.45,
      point,
      transmission(d).cutoff,
    );
  }
  footstep(
    surface = "concrete",
    x = this.ear.x,
    y = this.ear.y - 1.61,
    z = this.ear.z,
  ) {
    const key = "footstep-" + surface;
    this.event(
      soundKind(key) ? key : "footstep-concrete",
      x,
      y,
      z,
      0.966 + 0.068 * Math.random(),
    );
  }
  door(kind, x, y, z) {
    this.event(
      kind === "lift"
        ? "lift-door"
        : kind === "turnstile"
          ? "turnstile"
          : "door",
      x,
      y,
      z,
    );
  }
  ping(kind, x, y, z) {
    this.event(eventKeys[kind] ?? "card-reader", x, y, z);
  }
  update(p, active, interior = false, aperture = 0, options = {}) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.owner.disposed) return;
    if (!sharedVolume) {
      for (const id of this.voices.keys()) this.release(id, true);
      return;
    }
    this.ear = { x: p.x, y: (p.y ?? 0) + 1.61, z: p.z };
    const step = Math.floor(p.stride / Math.PI);
    if (Number.isFinite(step)) {
      if (
        options.onFoot !== false &&
        p.walkSpeed > 0 &&
        this.step != null &&
        step > this.step
      )
        this.footstep(options.surface ?? "concrete");
      this.step = step;
    }
    const cart = options.shuttle;
    if (cart)
      this.vehicle(
        "electric-cart",
        cart.x,
        cart.y,
        cart.z,
        cart.speed / (24 / 3.6),
      );
    for (const lift of options.lifts?.values() ?? []) {
      const id = lift.d.code,
        x = lift.d.x + 11,
        y = lift.y + 1,
        z = lift.d.z + 20.85;
      const moving = this.external.has("lift/" + id);
      if (lift.moving || moving)
        this.lift(lift.moving ? "move" : "stop", x, y, z, lift.speed / 2, id);
      if (moving && !lift.moving) this.lift("arrival", x, y, z);
    }
    const l = ctx.listener,
      yaw = p.yaw ?? 0;
    locate(l, this.ear);
    if (l.forwardX) {
      l.forwardX.value = -Math.sin(yaw);
      l.forwardZ.value = -Math.cos(yaw);
    } else l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
    const d = active?.d,
      f = active?.f,
      hall = f?.code ?? "hall",
      shell = d?.shell;
    const layout = lineHallOf(d, f),
      doors = active?.inner?.roomDoors?.snapshot();
    const width = 2 * (layout?.half ?? shell?.hallHalfWidth),
      depth = layout ? layout.front - layout.north : 2 * shell?.hallHalfDepth;
    const roomData =
      options.room ??
      (this.room.volumeM3
        ? this.room
        : width && depth
          ? {
              volumeM3: width * depth * H,
              surfaceM2: 2 * (width * depth + H * (width + depth)),
            }
          : {});
    room(this.owner, interior, roomData);
    const machines = [],
      wanted = [],
      running = new Set();
    const path = (item, clear = 1) => {
      const meters = distance(this.ear, item);
      const obstruction =
        options.path?.(this.ear, item) ??
        roomPath(layout, d, doors, this.ear, item);
      const loss = transmission(
        meters,
        clear * (obstruction.aperture ?? 1),
        obstruction.walls ?? 0,
      );
      return {
        ...item,
        meters,
        cutoff: loss.cutoff,
        gain: levelFor(item.profile, meters) * loss.gain * (item.volume ?? 1),
      };
    };
    // Production lines draw from hall groups and have no teaching stations.
    // Only run objects with a live inspection, never infer power from a mesh.
    const selection = options.selection;
    if (selection?.inspection?.running && d && f) {
      for (const g of layout?.groups ?? []) {
        const item = g.items.find(
          (i) => objectCode(hall, i.n) === selection.code,
        );
        if (!item) continue;
        // group.kind is a drawing family. Both overlock and lockstitch
        // meshes use "sewing", so only a genuine machine key takes priority.
        const profile = soundForMachine(g.machineKind, g.name);
        if (profile && !profile.duration)
          machines.push(
            path(
              {
                id: selection.code,
                profile,
                x: d.x + item.x,
                y: f.level * H + (item.y ?? g.height / 2),
                z: d.z + item.z,
                speed: ratio(selection.inspection.speed),
              },
              interior ? 1 : aperture,
            ),
          );
        break;
      }
    }
    for (const unit of active?.inner?.stations ?? []) {
      const { spec, state, group } = unit;
      if (
        !state.running ||
        state.isolated ||
        state.locked ||
        state.power === false
      )
        continue;
      const profile = soundForMachine(spec.key, spec.title);
      if (!profile || profile.duration) continue;
      const speed = machineSpeed(state, profile, this.speed);
      if (!speed) continue;
      const pos = group.position,
        id = hall + "/" + unit.id;
      machines.push(
        path(
          {
            id,
            profile,
            x: d.x + pos.x,
            y: f.level * H + (pos.y ?? 0) + 1.1,
            z: d.z + pos.z,
            speed,
          },
          interior ? 1 : aperture,
        ),
      );
      running.add(id);
    }
    machines.sort((a, b) => a.meters - b.meters);
    const capacity = budget(this.owner.pool) - 1;
    const points = Math.min(3, Math.max(1, capacity - 1));
    wanted.push(...machines.slice(0, points));
    const rest = machines.slice(points);
    if (rest.length) {
      let lead = rest[0],
        power = 0;
      for (const m of rest) {
        power += m.gain * m.gain;
        if (m.gain > lead.gain) lead = m;
      }
      wanted.push({
        ...lead,
        id: "hall/" + hall,
        bed: true,
        diffuse: true,
        gain: Math.min(0.64, Math.sqrt(power)),
      });
    }
    const extra = [...this.external.values()]
      .map((item) =>
        path(item, interior && item.id.startsWith("vehicle/") ? aperture : 1),
      )
      .filter((item) => item.gain > 0.001)
      .sort((a, b) => b.gain - a.gain);
    wanted.push(...extra);
    const ambient = (key, gain, clear = 1) => {
      const profile = soundKind(key),
        loss = transmission(0, clear);
      wanted.push({
        id: "air/" + key,
        profile,
        speed: 1,
        diffuse: true,
        gain: levelFor(profile) * gain * loss.gain,
        cutoff: loss.cutoff,
      });
    };
    if (interior) {
      ambient("fan", 0.72);
      if (machines.some((m) => m.profile.speed.unit === "stitches/min"))
        ambient("ambient-crowd-sewing", 0.52);
      if (options.place) {
        const area = "ambient-" + options.place;
        if (soundKind(area)) ambient(area, 1);
      }
    }
    const hour = options.hour ?? new Date().getHours(),
      night = hour < 5 || hour >= 19;
    const clear = interior ? aperture : 1;
    ambient("ambient-wind", night ? 0.69 : 1, clear);
    if (!night)
      ambient("ambient-birds", hour < 8 || hour >= 16 ? 1 : 0.42, clear);
    const origin = this.site?.origin;
    const bank = origin
      ? Math.max(
          0,
          nearestOnRiver(origin.x + p.x, origin.z + p.z).distance -
            parkRiver.width / 2,
        )
      : Infinity;
    if (options.river ?? this.site?.river ?? bank < 75)
      ambient(
        "ambient-river",
        (night ? 0.78 : 1) / (1 + (Number.isFinite(bank) ? bank : 0) / 18),
        clear,
      );
    if (this.site?.roads || options.road)
      ambient("ambient-road", night ? 0.54 : 1, clear);
    const keep = new Map(wanted.slice(0, capacity).map((s) => [s.id, s]));
    for (const id of this.voices.keys())
      if (!keep.has(id))
        this.release(id, running.has(id) || id.startsWith("air/"));
    // Spread cold synthesis over updates on low-core devices. Existing
    // positions, interlocks, gain and pitch must still update every tick.
    let cold = false;
    for (const s of keep.values()) {
      if (this.owner.config.small && !this.voices.has(s.id)) {
        if (cold) continue;
        cold = true;
      }
      this.voice(s, s.gain, s.cutoff);
    }
  }
  dispose() {
    this.off();
    this.voices.clear();
    this.external.clear();
    dispose(this.owner);
  }
}

// What an object in a 3D view sounds like while it runs, or null if it is
// silent. Nothing sounds before the visitor starts it or presses the speaker.
// Call sync after every change, including automatic stops and disassembly.
export function objectSound(
  inspection,
  { model, object, onSounding, ...options } = {},
) {
  const player = createObjectSound({
    kind:
      model?.machineKind ??
      model?.group?.machineKind ??
      object?.machineKind ??
      model?.outdoor ??
      model?.kind,
    title: object?.title || model?.group?.name || model?.label,
    ...options,
  });
  if (!inspection || !player.available) {
    player.dispose();
    return null;
  }
  let armed = false;
  function sync() {
    const { running, apart, speed } = inspection.state(),
      sounds = armed && Boolean(running) && !apart;
    player.setSpeed(speed);
    if (sounds) player.start();
    else player.stop();
    onSounding?.(sounds);
  }
  return {
    sync,
    arm() {
      armed = true;
      sync();
    },
    dispose: () => player.dispose(),
  };
}
