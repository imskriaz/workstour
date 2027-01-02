import test from "node:test";
import assert from "node:assert/strict";
import { STATION_ROWS } from "../shared/station-forms.js";
import {
  machineFacts,
  kindOf,
  SEWING_HEAD_KEYS,
} from "../core/machine-kinds.js";
import {
  allSoundKinds,
  soundKind,
  soundForMachine,
  validateSound,
  hasSoundDecision,
  SOUND_KINDS,
} from "../core/sound-kinds.js";
import { peak, rms, synthesizeSound, MAX_SAMPLE } from "../src/sound-synth.js";
import * as audio from "../src/park-sound.js";

test("catalogue covers every station, maker variant and sewing head, with explicit silent objects", () => {
  const keys = new Set([
    ...STATION_ROWS.flat(),
    ...machineFacts.ids(),
    ...SEWING_HEAD_KEYS,
  ]);
  for (const key of keys) {
    assert.ok(hasSoundDecision(key), key);
    const kind = kindOf(key),
      s = soundForMachine(key);
    if (kind.type === "powered" || kind.ratedSpeed) assert.ok(s, key);
    if (s) {
      validateSound(s);
      assert.equal(s.ratedSpeed, kind.ratedSpeed);
      if (s.ratedSpeed?.unit === "m/min")
        assert.equal(s.speed.value, s.ratedSpeed.value);
    }
  }
  assert.equal(soundKind("card").ratedSpeed.unit, "kg/h");
  assert.equal(soundKind("card").rateHz, 9);
  assert.equal(soundKind("fabricinspection").rateHz, 4);
  for (const [key, value] of Object.entries({
    sewing: 5000,
    overlock: 7000,
    bartack: 3300,
    spindles: 28000,
    comber: 600,
    flyer: 1500,
    airjetloom: 1000,
    waterjetloom: 600,
  })) {
    assert.equal(soundKind(key).rateHz, value / 60, key);
  }
  for (const s of Object.values(SOUND_KINDS)) {
    assert.ok(
      s.sources.every(
        (x) =>
          x.supports && (!x.url.includes("youtube.com") || x.heard === false),
      ),
    );
    assert.ok(Object.isFrozen(s));
  }
  for (const changes of [
    { speed: null },
    { order: 0 },
    { levelDbA: Infinity },
    { distanceM: 0 },
    { sources: [] },
    { noise: 2 },
    { rateHz: NaN },
    { spectrum: [] },
    { rundownSec: -1 },
  ]) {
    assert.throws(() => validateSound({ ...soundKind("pump"), ...changes }));
  }
});

test("specific kinds beat titles, silent objects do not offer a player", () => {
  for (const [key, title, expected] of [
    ["overlock", "Lockstitch sewing machine", "overlock"],
    [null, "Sample overlock machine", "overlock"],
    [null, "Single-needle lockstitch sewing head", "sewing"],
    ["unknown", "Ring frame, 1,200 spindles", "spindles"],
    ["", "Flatlock machine, 3-thread", "flatlock"],
    ["", "Fabric inspection machine", "fabricinspection"],
    ["", "Cooling tower", "coolingtower"],
    ["", "Air-jet loom", "airjetloom"],
    ["", "Country boat", "vehicle-nouka"],
  ])
    assert.equal(soundForMachine(key, title)?.machineKey, expected, title);
  for (const [kind, title] of [
    ["table", "Sewing machine"],
    ["rack", ""],
    ["", "Generator room"],
    ["", "Compressor log"],
    ["", "Sewing machine operator"],
    ["", "Unknown"],
    ["ambient-prayer-call", ""],
  ]) {
    const player = audio.createObjectSound({ kind, title });
    assert.equal(player.available, false, title);
    player.start();
    player.dispose();
  }
  assert.equal(
    audio.createObjectSound({ kind: "pump", enabled: false }).available,
    false,
  );
});

// Independent radix-2 transform. The bins below come from the publications,
// not from the synthesizer's harmonic list.
function fft(samples) {
  const n = samples.length,
    re = Float64Array.from(samples),
    im = new Float64Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let k = n >> 1;
    while (j & k) {
      j ^= k;
      k >>= 1;
    }
    j ^= k;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let width = 2; width <= n; width *= 2) {
    for (let i = 0; i < width / 2; i++) {
      const angle = (-2 * Math.PI * i) / width,
        c = Math.cos(angle),
        s = Math.sin(angle);
      for (let j = i; j < n; j += width) {
        const k = j + width / 2,
          a = c * re[k] - s * im[k],
          b = s * re[k] + c * im[k];
        re[k] = re[j] - a;
        im[k] = im[j] - b;
        re[j] += a;
        im[j] += b;
      }
    }
  }
  return Float64Array.from(
    { length: n / 2 },
    (_, i) => Math.hypot(re[i], im[i]) / n,
  );
}
// Four seconds put the 145 Hz blade pass at 1.25x on a whole FFT bin.
const sr = 16384,
  seconds = 4;
function spectrum(key, speed = 1) {
  return fft(
    synthesizeSound(soundKind(key), {
      sampleRate: sr,
      duration: seconds,
      speed,
    }),
  );
}
test("measured FFT lines and reference rotational frequencies persist across speed changes", () => {
  for (const [key, targets] of [
    ["transformer", [100, 200, 300, 400, 500]],
    ["pump", [145, 290]],
    ["generator", [100]],
    ["vehicle-launch", [90]],
    ["sewing", [5000 / 60]],
    ["spindles", [28000 / 60]],
    ["overlock", [7000 / 60]],
  ]) {
    for (const speed of [0.5, 1, 1.25, 2]) {
      const bins = spectrum(key, speed);
      for (const hz of targets) {
        const i = Math.round(hz * speed * seconds);
        assert.ok(
          bins[i] > Math.max(bins[i - 1], bins[i + 1], 0.0001) * 4,
          key + " " + hz + " at " + speed,
        );
      }
    }
  }
});
test("shuttle impact bands and foliage noise shape", () => {
  function energy(bins, lo, hi) {
    return rms(bins.slice(lo * seconds, hi * seconds));
  }
  const loom = spectrum("shuttleloom"),
    wind = spectrum("ambient-wind");
  for (const hz of [2000, 4000])
    assert.ok(energy(loom, hz - 100, hz + 100) > energy(loom, 2800, 3000));
  assert.ok(energy(wind, 100, 1000) > energy(wind, 4100, 5000) * 2);
});
test("all profiles are deterministic, nonzero and bounded, including across each periodic seam", () => {
  for (const s of allSoundKinds()) {
    const opts = { duration: s.duration || 1.17, sampleRate: 16000, seed: 17 };
    const x = synthesizeSound(s, opts);
    assert.deepEqual(x, synthesizeSound(s, opts), s.id);
    assert.ok(peak(x) <= MAX_SAMPLE + 0.000001 && rms(x) > 0.0001, s.id);
    if (s.duration) {
      assert.ok(x[0] === 0 && x.at(-1) === 0, s.id);
    } else {
      // A periodic waveform normally has a nonzero final sample difference.
      // Compare seam slope and curvature to ordinary internal differences.
      let delta = 0,
        curve = 0;
      for (let i = 2; i < x.length; i++) {
        delta = Math.max(delta, Math.abs(x[i] - x[i - 1]));
        curve = Math.max(curve, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]));
      }
      assert.ok(Math.abs(x[0] - x.at(-1)) <= 1.15 * delta, s.id);
      assert.ok(Math.abs(x[1] - 2 * x[0] + x.at(-1)) <= 1.15 * curve, s.id);
    }
  }
});
test("air, walls and door aperture reduce brightness and level", () => {
  const near = audio.transmission(1);
  assert.ok(audio.transmission(20).cutoff < near.cutoff);
  for (const loss of [audio.transmission(1, 0), audio.transmission(1, 1, 2)]) {
    assert.ok(loss.cutoff < near.cutoff && loss.gain < near.gain);
  }
});

function testContext() {
  const sources = [],
    buffers = [];
  const param = () => ({
    value: 0,
    cancelScheduledValues() {},
    setValueAtTime(n) {
      this.value = n;
    },
    setTargetAtTime(n) {
      this.value = n;
    },
    linearRampToValueAtTime(n, end) {
      this.value = n;
      this.end = end;
    },
  });
  const node = () => ({
    connect(other) {
      return other;
    },
    disconnect() {},
    setPosition() {},
    gain: param(),
    frequency: param(),
    Q: param(),
    playbackRate: param(),
  });
  return {
    sources,
    buffers,
    currentTime: 1,
    state: "running",
    sampleRate: 16000,
    destination: node(),
    listener: { ...node(), setOrientation() {} },
    createBuffer(channels, length, sr) {
      const data = Array.from(
        { length: channels },
        () => new Float32Array(length),
      );
      const b = { duration: length / sr, getChannelData: (i) => data[i] };
      buffers.push(b);
      return b;
    },
    createGain: node,
    createWaveShaper: node,
    createBiquadFilter: node,
    createConvolver: node,
    createPanner: node,
    createBufferSource() {
      const s = {
        ...node(),
        start() {
          sources.push(s);
        },
        stop(time) {
          s.stopTime = time;
        },
      };
      return s;
    },
    finish() {
      for (const s of [...sources])
        if (!s.done && (s.stopTime || !s.loop)) {
          s.done = true;
          s.onended();
        }
    },
    active() {
      return sources.filter((x) => !x.done);
    },
  };
}
test("missing or denied storage uses default, explicit zero survives, volume is private", async (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else delete globalThis.localStorage;
  });
  for (const [index, stored] of [
    null,
    "0",
    "0.71",
    "denied",
    "broken",
  ].entries()) {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem() {
          if (stored === "denied") throw Error();
          return stored;
        },
      },
    });
    const mod = await import("../src/park-sound.js?volume=" + index);
    assert.equal(mod.getSharedVolume(), [0.32, 0, 0.71, 0.32, 0.32][index]);
    assert.equal("sharedVolume" in mod, false);
  }
});
test("one shared context, lazy player, speed ramps, mute, cache and independent disposal", () => {
  const context = testContext(),
    values = [],
    off = audio.onVolumeChange((v) => values.push(v));
  const park = new audio.WorksAudio({}, { context, reverb: false });
  const player = audio.createObjectSound({
    title: "Ring frame, 1,200 spindles",
    context,
  });
  const initial = audio.getSharedVolume();
  player.setVolume(0.48);
  player.setSpeed(0.5);
  assert.equal(context.sources.length, 0);
  park.start();
  player.start();
  player.start();
  const source = context.sources[0];
  assert.ok(Math.abs(source.playbackRate.value - 0.5) < 0.001);
  assert.equal(source.playbackRate.end, 1 + soundKind("spindles").startupSec);
  player.setSpeed(2);
  assert.ok(Math.abs(source.playbackRate.value - 2) < 0.002);
  player.stop();
  assert.ok(source.stopTime >= 1 + soundKind("spindles").rundownSec);
  context.finish();
  const cached = context.buffers.length;
  player.start();
  assert.equal(context.buffers.length, cached);
  park.dispose();
  player.setSpeed(0.75);
  assert.ok(context.active().length > 0);
  player.setVolume(0);
  context.finish();
  assert.equal(context.active().length, 0);
  player.setVolume(0.37);
  assert.ok(context.active().length);
  player.dispose();
  context.finish();
  off();
  audio.setSharedVolume(initial);
  assert.deepEqual(values, [0.48, 0, 0.37]);
});
test("one real source budget includes events, beds, viewers and fading tails", () => {
  const context = testContext(),
    config = { context, maxVoices: 5, reverb: false };
  assert.throws(() => new audio.WorksAudio({}, { maxVoices: 99 }), /maxVoices/);
  const park = new audio.WorksAudio({}, config);
  const player = audio.createObjectSound({ ...config, kind: "sewing" });
  const p = { x: 0, y: 0, z: 0 },
    stations = Array.from({ length: 80 }, (_, id) => ({
      id,
      state: { running: true },
      spec: { key: "sewing" },
      group: { position: { x: id, z: 0 } },
    }));
  const active = { d: p, f: { level: 0, code: "F" }, inner: { stations } };
  park.start();
  for (let i = 0; i < 4; i++) park.update(p, active, true, 1);
  assert.equal(park.voices.size, 4);
  assert.ok(park.voices.has("hall/F"));
  for (let i = 0; i < 30; i++) park.footstep("metal");
  assert.equal(context.active().length, 5);
  stations[0].state.running = false;
  park.update(p, active, true, 1);
  player.start();
  assert.equal(context.active().length, 5);
  context.finish();
  assert.ok(context.active().length <= 5);
  park.dispose();
  context.finish();
  assert.equal(context.active().length, 1);
  player.dispose();
  context.finish();
  assert.equal(context.active().length, 0);
});

test("production hall inspection uses the selected head, respects panel speed and stops", async () => {
  const { WORLD } = await import("../core/world.js");
  const { lineHallOf } = await import("../core/line-layout.js");
  const { objectCode } = await import("../core/codes.js");
  const f = WORLD.floors.find((f) => f.code === "C23F6"),
    d = WORLD.buildings[f.division - 1];
  const g = lineHallOf(d, f).groups.find((g) => g.name === "Overlock machine");
  const item = g.items[0],
    p = { x: d.x + item.x, y: 0, z: d.z + item.z };
  const context = testContext(),
    park = new audio.WorksAudio({}, { context, reverb: true });
  const selection = {
    code: objectCode(f.code, item.n),
    inspection: { running: true, speed: 0.5 },
  };
  const update = () =>
    park.update(p, { d, f, inner: { stations: [] } }, true, 0, {
      selection,
      hour: 11,
    });
  park.start();
  update();
  const v = park.voices.get(selection.code);
  assert.equal(v.s.machineKey, "overlock");
  assert.equal(v.speed, 0.5);
  selection.inspection.speed = 2;
  update();
  assert.equal(v.speed, 2);
  selection.inspection.running = false;
  update();
  assert.ok(v.ending);
  park.dispose();
  context.finish();
});

test("an object sounds only once started, while it runs joined", () => {
  const context = testContext(),
    state = { running: true, apart: false, speed: 1 },
    heard = [],
    options = {
      context,
      model: { group: { kind: "sewing", name: "Overlock machine" } },
    };
  const sound = audio.objectSound(
    { state: () => state },
    { ...options, onSounding: (on) => heard.push(on) },
  );
  audio.setSharedVolume(0.35);
  sound.sync();
  assert.equal(context.sources.length, 0);
  sound.arm();
  assert.ok(context.active().length);
  state.apart = true;
  sound.sync();
  context.finish();
  assert.equal(context.active().length, 0);
  assert.deepEqual(heard, [false, true, false]);
  sound.dispose();
  assert.equal(audio.objectSound(null, options), null);
});

test("time of day, room attenuation, transport and event routing use the data", () => {
  const context = testContext(),
    park = new audio.WorksAudio(
      { river: true, roads: true },
      { context, maxVoices: 12, reverb: false },
    );
  const p = { x: 0, y: 0, z: 0 };
  park.start();
  park.vehicle("covered-van", 2, 1, 0, 0.9);
  park.place("office", 1, 1, 0);
  park.lift("move", 0, 1, 0);
  for (let i = 0; i < 8; i++) park.update(p, null, false, 0, { hour: 7 });
  assert.ok(park.voices.has("air/ambient-birds"));
  assert.equal(park.voices.get("vehicle/covered-van").s.id, "vehicle-van");
  const vehicle = park.voices.get("vehicle/covered-van");
  const outside = vehicle.target;
  park.update(p, null, true, 0, { hour: 22 });
  assert.ok(vehicle.target < outside);
  assert.ok(!park.voices.has("air/ambient-birds"));
  park.vehicle("covered-van", 2, 1, 0, 0);
  park.lift("stop", 0, 1, 0);
  context.finish();
  park.ping("click", 0, 1, 0);
  park.ping("deny", 0, 1, 0);
  assert.ok(
    context.sources.at(-1).buffer.duration >
      context.sources.at(-2).buffer.duration,
  );
  park.dispose();
  context.finish();
});

test("park and object share the primary buffer and the absolute source ceiling", () => {
  const context = testContext(),
    options = { context, maxVoices: 12, reverb: false };
  const park = new audio.WorksAudio({}, options);
  const player = audio.createObjectSound({ ...options, kind: "sewing" });
  park.start();
  park.voice(
    { id: "point", profile: soundKind("sewing"), x: 0, y: 1, z: 0 },
    0.5,
    6000,
  );
  player.start();
  assert.equal(context.sources[0].buffer, context.sources[1].buffer);
  for (let i = 0; i < 40; i++) park.ping("click", 1, 1, 1);
  assert.equal(context.active().length, 12);
  park.dispose();
  player.dispose();
  context.finish();
  assert.equal(context.active().length, 0);
});
