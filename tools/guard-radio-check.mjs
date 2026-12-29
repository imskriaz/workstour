import assert from "node:assert/strict";
import { screenPoint, telemetry, waitFor } from "./kit.mjs";

export async function dragAcross(page, [x, y], touch) {
  if (!touch) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    return;
  }
  const driver = await page.context().newCDPSession(page);
  const finger = (type, touchPoints) =>
    driver.send("Input.dispatchTouchEvent", { type, touchPoints });
  try {
    await finger("touchStart", [{ x, y, id: 1 }]);
    await finger("touchMove", [{ x: x + 40, y, id: 1 }]);
    await finger("touchMove", [{ x, y, id: 1 }]);
    await finger("touchEnd", []);
  } finally {
    await driver.detach();
  }
}

export async function checkGuardRadio({
  page,
  aim,
  choose,
  shot,
  touch,
  building,
  desk,
  handset,
  radioPoint,
}) {
  const { floorGuard: guard } = await telemetry(page);
  const deskX = building.x + desk.x,
    deskZ = building.z + desk.z,
    [width, height, depth] = desk.size,
    rest = [building.x + handset.x, handset.y, building.z + handset.z];
  // The handset sits east of the desk centre. Frame the desk, leaving
  // enough space for a genuinely off-centre tap even on a short screen.
  await aim(deskX, 0.94, (deskZ + guard.z) / 2);
  const pixel = await screenPoint(page, ...radioPoint);
  assert.ok(Math.abs(pixel[0] - page.viewportSize().width / 2) > 12);
  for (const x of [deskX - width / 2, deskX + width / 2]) {
    await screenPoint(page, x, height, deskZ + depth / 2);
    await screenPoint(page, x, 0.02, deskZ + depth / 2);
  }
  await screenPoint(page, guard.x, 0.02, guard.z);
  await screenPoint(page, guard.x, 1.8, guard.z);
  await screenPoint(page, rest[0], 1.8, guard.z);

  const beforeDrag = await telemetry(page);
  await dragAcross(page, pixel, touch);
  await page.waitForTimeout(250);
  const before = await telemetry(page);
  assert.equal(
    before.events["control:used"],
    beforeDrag.events["control:used"],
  );
  assert.equal(
    before.events["ground:chosen"],
    beforeDrag.events["ground:chosen"],
  );
  assert.equal(before.floorGuard.radio ?? null, null);
  assert.deepEqual(before.position, beforeDrag.position);
  assert.equal(before.floorGuard.duty, "post");
  if (!touch) {
    await page.mouse.move(...pixel);
    await waitFor(
      page,
      (t, prompt) => t.hover?.prompt === prompt,
      `${handset.code} · Watch the guard’s training radio check`,
    );
  }
  const ink = () =>
    page.evaluate(() => ({
      plate: window.guardRadioInk,
      fixtures: window.guardPlaques,
      book: window.floorRegisterInk,
    }));
  const beforeInk = await ink();
  await page.evaluate(() => {
    const canvas = document.querySelector("#world canvas");
    const samples = (window.guardRadioSamples = []);
    const record = () => {
      const { floorGuard, guardRadio, fieldOfView } = JSON.parse(
        canvas.dataset.telemetry,
      );
      samples.push({
        stage: floorGuard?.radio ?? null,
        guardRadio,
        fieldOfView,
      });
    };
    const observer = new MutationObserver(record);
    observer.observe(canvas, {
      attributes: true,
      attributeFilter: ["data-telemetry"],
    });
    window.stopGuardRadioSamples = () => {
      observer.disconnect();
      return samples;
    };
  });

  const uses = before.events["control:used"] ?? 0;
  await choose(...pixel);
  await waitFor(
    page,
    (t, count) =>
      t.events["control:used"] === count && t.floorGuard.radio === "approach",
    uses + 1,
  );
  // Beyond the pointer pairing window, the handset must reject a new request
  // while allowing the demonstration already in progress to finish once.
  await page.waitForTimeout(420);
  assert.equal((await telemetry(page)).floorGuard.radio, "approach");
  await choose(...pixel);
  await waitFor(
    page,
    (t, count) => t.events["control:used"] === count,
    uses + 2,
  );
  for (const stage of ["pickup", "lift", "talk", "listen", "lower", "return"]) {
    await waitFor(page, (t, stage) => t.floorGuard.radio === stage, stage);
    if (touch && (stage === "talk" || stage === "listen")) {
      const words = stage === "talk" ? "Press to talk" : "Control replies";
      await page
        .locator("#prompt")
        .filter({ hasText: words })
        .waitFor({ timeout: 1200 });
      const box = await page.locator("#prompt").boundingBox();
      assert.ok(
        box && box.x > 0 && box.x + box.width < page.viewportSize().width,
      );
    }
    if (touch && stage === "return")
      assert.ok(await page.locator("#prompt").isHidden());
    await shot(`guard-radio-${stage}`);
  }
  await waitFor(
    page,
    (t) =>
      t.floorGuard.radio === null &&
      t.floorGuard.duty === "post" &&
      t.guardRadio === null,
  );
  await page.waitForTimeout(500);
  const after = await telemetry(page);
  assert.equal(
    after.floorGuard.radio,
    null,
    "The second request did not queue another call",
  );
  assert.equal(after.guardRadio, null);
  const samples = await page.evaluate(() => window.stopGuardRadioSamples());
  const stages = samples
    .filter(({ stage }, i) => stage && stage !== samples[i - 1]?.stage)
    .map(({ stage }) => stage);
  assert.deepEqual(stages, [
    "approach",
    "pickup",
    "lift",
    "talk",
    "listen",
    "lower",
    "replace",
    "return",
  ]);
  assert.ok(
    samples.every(({ fieldOfView }) => fieldOfView > 65.8),
    "The view stays wide throughout the training call",
  );
  const atRest = (position) =>
    Math.hypot(...position.map((coordinate, i) => coordinate - rest[i])) <
    0.015;
  assert.ok(
    atRest(
      samples.find(({ stage }) => stage === "approach").guardRadio.position,
    ),
  );
  const returned = samples.findLast(
    ({ stage }) => stage === "return",
  ).guardRadio;
  assert.ok(
    atRest(returned.position),
    "The handset returned to its displayed position",
  );
  assert.equal(returned.pressed, false);
  for (const stage of ["talk", "listen"]) {
    const held = samples.filter((sample) => sample.stage === stage);
    for (const { guardRadio } of held) {
      assert.equal(guardRadio.stage, stage);
      assert.equal(guardRadio.pressed, stage === "talk");
      assert.ok(
        guardRadio.position[1] > rest[1] + 0.15,
        "The guard lifted the radio off the desk",
      );
    }
  }
  for (const field of [
    "card",
    "visitorJourney",
    "position",
    "doorOpen",
    "floor",
  ]) {
    assert.deepEqual(after[field], before[field], field);
  }
  for (const field of ["checks", "log", "reviews", "x", "y", "z"]) {
    assert.deepEqual(after.floorGuard[field], before.floorGuard[field], field);
  }
  for (const event of [
    "card:read",
    "door:refused",
    "door:opened",
    "door:crossed",
    "floor:entered",
    "crew:addressed",
  ]) {
    assert.equal(after.events[event], before.events[event], event);
  }
  assert.equal(await page.locator("#crew-radio").isVisible(), false);
  const afterInk = await ink();
  assert.deepEqual(afterInk.fixtures, beforeInk.fixtures);
  assert.deepEqual(afterInk.book, beforeInk.book);
  const plate = afterInk.plate.slice(beforeInk.plate.length);
  assert.equal(plate.length, stages.length);
  assert.match(plate[stages.indexOf("talk")].join(" "), /Press to talk/);
  assert.match(plate[stages.indexOf("listen")].join(" "), /Control replies/);
  assert.match(plate.at(-1).join(" "), /Show your pass/);
  return { stages, plate, rest, returned: returned.position, pixel };
}
