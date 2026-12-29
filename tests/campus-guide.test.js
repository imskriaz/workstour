import assert from "node:assert/strict";
import test from "node:test";
import { createCampusGuide, campusGuideFor } from "../core/campus-guide.js";

const campus = { slug: "visitor-centre", name: "Offices" };

test("every campus receives a stable liaison guide identity", () => {
  assert.deepEqual(campusGuideFor(campus), {
    id: "GUIDE-VISITOR-CENTRE",
    role: "Campus liaison guide",
    campus: "visitor-centre",
    name: "Offices liaison guide",
    office: "Liaison office",
  });
});

test("a guide offer accepts, follows, rides and arrives only on a granted floor", () => {
  const events = [];
  const guide = createCampusGuide({
    campus,
    hasGuide: true,
    canVisit: (id) => id === "C23F1",
    onChange: (event) => events.push(event),
  });
  assert.equal(guide.offer().changed, true);
  assert.equal(guide.accept().event, "guide:follow-started");
  assert.equal(guide.ask("C23F9").blocked, true);
  assert.equal(guide.ask("C23F1").event, "guide:destination-requested");
  assert.equal(guide.board().event, "guide:ride-boarded");
  assert.equal(guide.leave().event, "guide:ride-left");
  assert.equal(guide.arrived().event, "guide:arrived");
  assert.deepEqual(events, [
    "guide:offered",
    "guide:follow-started",
    "guide:destination-requested",
    "guide:ride-boarded",
    "guide:ride-left",
    "guide:arrived",
  ]);
});

test("a visitor without the add-on gets a purchase prompt and cannot accept", () => {
  const guide = createCampusGuide({ campus, hasGuide: false });
  assert.equal(guide.offer().event, "guide:purchase-needed");
  assert.equal(guide.accept().blocked, true);
});

test("a regional arrival gets the liaison for its current campus", () => {
  const guide = createCampusGuide({
    campus: { slug: "offices", name: "Offices" },
    hasGuide: true,
    canVisit: () => true,
  });
  guide.setCampus({ slug: "jute-mill", name: "Jute mill" });
  assert.equal(guide.offer().state.guideDecision, "pending");
  assert.equal(guide.accept().state.guide.campus, "jute-mill");
});
