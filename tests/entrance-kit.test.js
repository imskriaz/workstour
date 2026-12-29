import assert from "node:assert/strict";
import test from "node:test";
import laboratory from "../core/campus-plan-12.js";
import buying from "../core/campus-plan-13.js";
import depot from "../core/campus-plan-14.js";
import teaching from "../core/campus-plan-22.js";
import arrival from "../core/campus-plan-23.js";
import { gateReception } from "../core/entrance-kit.js";
import { floorSecurityPost } from "../core/door-post.js";
import { WORLD } from "../core/world.js";

test("common reception sets have independent installation rows and local equipment counts", () => {
  const receptions = [laboratory, buying, depot, teaching].map((plan) =>
    plan.sections.find((s) => s.id === "gate-reception"),
  );
  for (const reception of receptions) {
    assert.deepEqual(reception.equipment, [
      ["Reception counter", 1],
      ["Visitor waiting bench", 2],
      ["Visitor safety kit rack (vest, cap, ear plugs, mask)", 1],
      ["Locker for phones and bags", 12],
    ]);
    assert.deepEqual(reception.machines, [
      ["Visitor pass printer", 1],
      ["Intercom and telephone set", 1],
    ]);
  }
  for (const field of ["machines", "equipment"])
    for (const i of receptions[0][field].keys())
      assert.equal(new Set(receptions.map((r) => r[field][i])).size, 4);
  const independent = gateReception();
  independent.equipment[3][1] = 1;
  assert.equal(gateReception().equipment[3][1], 12);
  const visitor = arrival.sections.find((s) => s.id === "visitor-reception");
  assert.deepEqual(
    visitor.equipment.map((row) => row[1]),
    [1, 6, 2, 40, 1],
  );
  assert.equal(visitor.equipment[1][0], "Visitor waiting sofa");
  assert.deepEqual(
    visitor.machines.map((row) => row[1]),
    [2, 2, 1, 1],
  );
});
test("shared gate and guard definitions preserve specialised installations", () => {
  for (const [plan, cameras, readers] of [
    [laboratory, 6, 4],
    [buying, 4, 3],
    [teaching, 4, 2],
  ]) {
    const gate = plan.sections[0];
    assert.deepEqual(gate.machines, [
      ["CCTV camera", cameras],
      ["Access card reader", readers],
      ["Turnstile with pass reader", 1],
    ]);
  }
  assert.deepEqual(depot.sections[0].machines, [
    ["Boom barrier, lane in", 1],
    ["Boom barrier, lane out", 1],
    ["CCTV camera, gate and yard", 12],
    ["Number plate reader", 2],
  ]);
  const posts = [laboratory, buying, depot, teaching, arrival].map((p) =>
    p.sections.find((s) => s.perFloor),
  );
  for (const post of posts) {
    assert.deepEqual(post.machines.slice(0, 2), floorSecurityPost().machines);
    if (post === posts.at(-1))
      assert.deepEqual(post.equipment[0], [
        "Guard desk and wooden chair at the floor entrance",
        1,
      ]);
    else assert.deepEqual(post.equipment[0], floorSecurityPost().equipment[0]);
  }
  assert.equal(new Set(posts.map((p) => p.machines[1])).size, 5);
  assert.equal(
    WORLD.floorAtSection("testing-laboratory/gate-reception").campus,
    12,
  );
  assert.equal(
    WORLD.floorAtSection("container-depot/gate-reception").campus,
    14,
  );
  for (const slug of ["buying-office", "teaching-block"])
    assert.equal(WORLD.floorAtSection(slug + "/gate-reception").campus, 23);
  assert.equal(
    WORLD.floorAtSection("visitor-centre/visitor-reception").code,
    "C23F1",
  );
});
