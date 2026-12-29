import assert from "node:assert/strict";
import { stationCode } from "../core/codes.js";
import { telemetry, waitFor } from "./kit.mjs";

const key = "knife-sharpener";
const logTitle = "Knife change log";
const inspectionTitle = "Exposed assemblies";
const running = "Demonstration running";
const readBench = ({ cutting }) => cutting[key];

function otherStations({ cutting }) {
  return Object.fromEntries(
    Object.entries(cutting)
      .filter(([station]) => station !== key)
      .map(([station, { state }]) => {
        const { phase, count, ...controls } = state;
        return [station, state.continuous ? controls : { ...controls, count }];
      }),
  );
}

export async function checkSharpener({
  page,
  mark,
  report,
  floor,
  cuttingRegister,
  walk,
  activate,
  pressAt,
  shot,
}) {
  const { stations, records } = floor.fitOut;
  const benches = stations.filter(({ variant }) => variant === key);
  const [bench] = benches;
  assert.equal(
    benches.length,
    cuttingRegister.machines.find(({ name }) => name === "Knife sharpener")
      .count,
  );
  assert.equal(bench.support, undefined);
  assert.ok(cuttingRegister.records.includes(logTitle));
  assert.deepEqual(
    records.filter(({ station }) => station === key),
    [{ name: logTitle, station: key }],
  );

  const { x, z } = bench.stand;
  const rearCrossing = z + 0.8;
  await walk(0, 9.8);
  await walk(0, rearCrossing);
  await walk(x, rearCrossing);
  await walk(x, z);

  const initial = await telemetry(page);
  assert.equal(Object.keys(initial.cutting).length, stations.length);
  const independent = otherStations(initial);
  report.bench = {
    code: stationCode(floor.code, bench.id),
    actions: [],
    readouts: {},
    phases: [],
    otherStationsBefore: independent,
  };
  const select = async (action, message) => {
    const snapshot = await activate(report.bench, bench, action, message);
    assert.deepEqual(otherStations(snapshot), independent, action);
    return readBench(snapshot);
  };

  // The inspection page is drawn on a world-space texture. Observe the words
  // its real renderer draws while leaving the original canvas call in place.
  await page.evaluate(() => {
    const fill = CanvasRenderingContext2D.prototype.fillText;
    const pages = [];
    let surface;
    CanvasRenderingContext2D.prototype.fillText = function (words, ...args) {
      if (typeof words === "string" && words.endsWith("Station record")) {
        surface = this.canvas;
        pages.push([words]);
      } else if (this.canvas === surface) {
        pages.at(-1).push(words);
      }
      return fill.call(this, words, ...args);
    };
    window.sharpenerPages = pages;
  });
  const readPage = async (title, detail, suffix) => {
    await waitFor(page, (t) => t.fieldOfView <= 53);
    const words = await page.evaluate(() => window.sharpenerPages.at(-1));
    assert.equal(words?.[0].split(/\s+/)[0], report.bench.code);
    assert.equal(words[1], title);
    assert.ok(words.slice(2).join(" ").startsWith(detail), detail);
    report.bench.readouts[title] = words;
    await shot(suffix);
    const before = (await telemetry(page)).events["control:used"];
    const { width, height } = page.viewportSize();
    await pressAt([width / 2, height / 2]);
    await waitFor(
      page,
      (t, count) =>
        t.events["control:used"] === count + 1 && t.fieldOfView > 65.8,
      before,
    );
  };

  assert.equal(readBench(initial).state.count, 0);
  assert.equal(readBench(initial).state.running, false);
  assert.equal(readBench(initial).controls.inspect, undefined);
  const started = await select("start", running);
  assert.equal(started.state.running, true);
  assert.equal(started.state.count, 0);
  for (const [phase, suffix] of [
    [0.12, "running-early"],
    [0.52, "running-late"],
  ]) {
    await waitFor(
      page,
      (t, [key, phase]) => t.cutting[key].state.phase >= phase,
      [key, phase],
    );
    const current = await telemetry(page);
    report.bench.phases.push(readBench(current).state.phase);
    assert.deepEqual(otherStations(current), independent);
    await shot(suffix);
  }
  await waitFor(
    page,
    (t, key) => {
      const state = t.cutting[key].state;
      return !state.running && state.count === 1 && state.phase === 0;
    },
    key,
  );
  const complete = await telemetry(page);
  assert.equal(readBench(complete).state.feedback, "Demonstration complete");
  assert.deepEqual(otherStations(complete), independent);
  mark(`${report.bench.code} completed one independent demonstration.`);

  await select("start", running);
  await waitFor(page, (t, key) => t.cutting[key].state.phase >= 0.22, key);
  const { state: stopped } = await select("stop", /\bstopped\b/i);
  assert.equal(stopped.running, false);
  assert.equal(stopped.count, 1);
  assert.ok(stopped.phase >= 0.22 && stopped.phase < 1);
  report.bench.interruptedAt = stopped.phase;
  mark(
    `${report.bench.code} stopped mid-cycle with one completed demonstration.`,
  );

  for (const [action, message, field, value] of [
    ["guard", "Guard interlocked", "open", false],
    ["isolate", "Sources isolated", "isolated", true],
    ["lock", "Personal lock fitted", "locked", true],
    ["verify", "Energy not secured", "verified", false],
    ["release", "Stored energy relieved", "stored", false],
    ["verify", "Zero energy verified", "verified", true],
    ["guard", "Guard released", "open", true],
  ]) {
    const { state } = await select(action, message);
    assert.equal(state[field], value, action);
    assert.equal(state.count, 1);
    assert.equal(state.phase, stopped.phase);
  }
  assert.equal(
    (await select("reset", "Guard or isolation active")).state.resetRequired,
    true,
  );
  const inspected = await select("inspect", "Guard or isolation active");
  assert.equal(inspected.state.open, true);
  assert.equal(inspected.state.verified, true);
  await readPage(
    inspectionTitle,
    "Grinding wheel, shield and blade rest",
    "isolated-assemblies",
  );

  for (const [action, message, field] of [
    ["guard", "Guard secured", "open"],
    ["lock", "Personal lock removed", "locked"],
    ["isolate", "Supplies restored", "isolated"],
  ]) {
    const { state } = await select(action, message);
    assert.equal(state[field], false, action);
  }
  const refused = await select("start", "Reset before starting");
  assert.equal(refused.state.running, false);
  assert.equal(refused.controls.inspect, undefined);
  const reset = await select("reset", /\bmanual start required\b/i);
  assert.equal(reset.state.resetRequired, false);
  assert.equal(reset.state.running, false);
  assert.equal(reset.state.count, 1);
  mark(
    `${report.bench.code} opened after isolation and required a manual reset.`,
  );

  await select("start", running);
  await waitFor(
    page,
    (t, key) =>
      !t.cutting[key].state.running && t.cutting[key].state.count === 2,
    key,
  );
  const record = await select("record-0", "Demonstration complete");
  await readPage(
    logTitle,
    "Station, blade change, reason and isolation verification.",
    "knife-change-log",
  );
  const final = await telemetry(page);
  assert.deepEqual(readBench(final).state, record.state);
  report.bench.otherStationsAfter = otherStations(final);
  assert.deepEqual(report.bench.otherStationsAfter, independent);
  mark(
    `${report.bench.code} restarted, then opened its knife change log. Its completed count was two, and the other stations kept their controls and independent counts.`,
  );
}
