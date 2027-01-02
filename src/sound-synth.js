// No DOM or audio nodes. A loop is one period of a continuous signal:
// whole shaft turns, cyclic noise filter state and wrapped impact tails.
export const DEFAULT_SAMPLE_RATE = 22050;
export const MAX_SAMPLE = 0.94;
const tau = 2 * Math.PI;
export function seededRandom(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function rms(samples) {
  let power = 0;
  for (const x of samples) power += x * x;
  return Math.sqrt(power / Math.max(1, samples.length));
}
export function peak(samples) {
  let max = 0;
  for (const x of samples) max = Math.max(max, Math.abs(x));
  return max;
}
// This also keeps a one-pole filter continuous at the seam. A second pass
// starts with the exact steady-state residue of the preceding period.
function lowpass(values, edge, sr) {
  const memory = Math.exp((-tau * edge) / sr);
  let last = 0;
  for (const x of values) last = memory * last + (1 - memory) * x;
  last /= 1 - memory ** values.length;
  for (let i = 0; i < values.length; i++)
    values[i] = last = memory * last + (1 - memory) * values[i];
}
function bandNoise(n, sr, random, edges) {
  const noise = new Float32Array(n);
  for (let i = 0; i < n; i++) noise[i] = random() * 2 - 1;
  lowpass(noise, edges[1], sr);
  const bass = noise.slice();
  lowpass(bass, edges[0], sr);
  for (let i = 0; i < n; i++) noise[i] -= bass[i];
  return noise;
}
function addGrain(out, start, sr, frequency, length, level, random, character) {
  const n = out.length,
    count = Math.ceil(length * sr);
  const chirp = character === "birds",
    picker = character === "picker";
  const bend = chirp ? (random() - 0.5) * 0.95 : 0;
  const delta = (tau * frequency) / sr;
  for (let j = 0; j < count; j++) {
    const u = j / count;
    const amp = chirp
      ? Math.sin(Math.PI * u) ** 2
      : Math.exp(-7 * u) * Math.min(1, j / (sr * 0.0008));
    const phase = delta * j * (1 + bend * u);
    const ring = Math.sin(phase) + (picker ? 0.73 * Math.sin(phase * 2) : 0);
    const grit = chirp ? 0 : (random() - 0.5) * 0.65;
    out[(start + j) % n] += level * amp * (ring + grit);
  }
}
function impacts(out, s, sr, speed, random, loop) {
  const c = s.character,
    n = out.length,
    sec = n / sr,
    step = c === "step";
  const period = 1 / (s.rateHz * speed);
  const count =
    step || c === "slide" ? 2 : Math.max(1, Math.round(sec / period));
  const sparse = ["birds", "water", "crowd", "wind", "traffic"].includes(c);
  for (let i = 0; i < count; i++) {
    let at = i / count + ((random() - 0.5) * (sparse ? 0.7 : 0.035)) / count;
    if (step) at = i ? 0.47 : 0.012;
    if (c === "slide") at = i ? 0.91 : 0.015;
    if (!loop && !step && c !== "slide") at = (i + 0.1) / count;
    const hz =
      s.resonance *
      (c === "picker" ? 1 : 1 + (random() - 0.5) * (sparse ? 0.46 : 0.045));
    const len =
      c === "birds"
        ? 0.18
        : step
          ? s.resonance > 1000
            ? 0.155
            : 0.095
          : Math.min(0.19, period * 1.5, 0.038 + 18 / hz);
    const strength =
      (0.78 + 0.36 * random()) * s.impact * (step && i ? 0.55 : 1);
    const atSample = (Math.floor(at * n) + n) % n;
    addGrain(
      out,
      atSample,
      sr,
      hz,
      loop ? len : Math.min(len, (n - atSample) / sr),
      strength,
      random,
      c,
    );
    if (c === "birds")
      addGrain(
        out,
        (atSample + Math.round(0.23 * sr)) % n,
        sr,
        hz * 1.23,
        0.122,
        0.72 * strength,
        random,
        c,
      );
  }
}
export function fillSoundSamples(out, s, options = {}) {
  const {
    sampleRate: sr = DEFAULT_SAMPLE_RATE,
    seed = 9173,
    speed = 1,
    loopSafe: loop = !s.duration,
    layer = "mix",
  } = options;
  if (
    !(out instanceof Float32Array) ||
    !out.length ||
    !Number.isFinite(sr) ||
    sr < 8000 ||
    sr > 192000 ||
    !(speed > 0 && speed <= 4)
  )
    throw Error("Invalid sound buffer, speed or sample rate");
  const random = seededRandom(seed),
    n = out.length,
    seconds = n / sr,
    c = s.character;
  out.fill(0);
  if (layer !== "texture") {
    const turns = s.rateHz * speed * seconds;
    for (const { ratio, levelDb } of s.spectrum) {
      const cycles = (loop ? Math.round(turns) : turns) * ratio;
      if (cycles / seconds < 19 || cycles >= 0.46 * n || !s.tone) continue;
      const phase = tau * random(),
        increment = (tau * cycles) / n,
        amp = s.tone * 10 ** (levelDb / 20);
      for (let i = 0; i < n; i++)
        out[i] += amp * Math.sin(phase + i * increment);
    }
    if (s.impact) impacts(out, s, sr, speed, random, loop);
  }
  if (layer !== "motion") {
    const noise = bandNoise(n, sr, random, s.band);
    // Babble is a sum of independently modulated formant bands, without speech.
    if (c === "crowd") {
      for (const [low, high] of [
        [250, 550],
        [860, 1380],
        [1700, 2800],
      ]) {
        const voice = bandNoise(n, sr, random, [low, high]),
          phase = tau * random();
        const pulses = Math.ceil(seconds * (2 + random() * 3));
        for (let i = 0; i < n; i++)
          noise[i] +=
            (0.6 + 0.5 * Math.sin(phase + (tau * pulses * i) / n)) * voice[i];
      }
    }
    const amount = (s.noise * 0.31) / Math.max(0.001, rms(noise)),
      phase = tau * random(),
      changing = ["wind", "water", "traffic", "crowd"].includes(c);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      let env = 0.85 + 0.12 * Math.sin(phase + tau * u * 3);
      if (changing)
        env =
          0.65 +
          0.24 * Math.sin(phase + tau * u) +
          0.11 * Math.cos(tau * 5 * u);
      if (c === "step")
        env =
          Math.exp(-10 * u) +
          (u > 0.46 ? 0.48 * Math.exp(-10 * (u - 0.46)) : 0);
      if (c === "slide") env = Math.sin(Math.PI * u);
      if (c === "birds") env = 0.018;
      out[i] += amount * env * noise[i];
    }
  }
  if (!loop) {
    const attack = sr * (options.startupSec ?? s.startupSec),
      release = sr * (options.rundownSec ?? s.rundownSec);
    for (let i = 0; i < n; i++)
      out[i] *=
        Math.sin(
          Math.PI *
            0.5 *
            Math.min(
              1,
              i / Math.max(1, attack),
              (n - 1 - i) / Math.max(1, release),
            ),
        ) ** 2;
  }
  const gain = Math.min(
    MAX_SAMPLE / Math.max(0.001, peak(out)),
    0.155 / Math.max(0.001, rms(out)),
  );
  for (let i = 0; i < n; i++) out[i] *= gain;
  return out;
}
export function synthesizeSound(s, options = {}) {
  const sr = options.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const seconds = options.duration ?? (s.duration || 3);
  if (!(seconds > 0 && seconds <= 60 && sr >= 8000 && sr <= 192000))
    throw Error("Invalid synthesis duration or sample rate");
  return fillSoundSamples(
    new Float32Array(Math.round(sr * seconds)),
    s,
    options,
  );
}
