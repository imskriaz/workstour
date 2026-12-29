import assert from "node:assert/strict";
import test from "node:test";
import {
  createVisitorCentreJourney,
  visitorCentreJourneySteps,
} from "../core/visitor-centre-journey.js";
import { VISITOR_GUIDE } from "../core/visitor-centre-pass.js";
import { WORLD } from "../core/world.js";
import { lineHallOf } from "../core/line-layout.js";
import { floorDetail } from "../server/floors.js";
import { accounts, auth } from "../server/auth.js";
import { app } from "../server/http.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { siteOf } from "../shared/site.js";

const arrival = "2026-12-20T08:00:00.000Z";
const departure = "2026-12-20T10:00:00.000Z";

test("the badge's guide is exactly one installed reception post", () => {
  const site = siteOf("visitor-centre");
  const floor = floorDetail(site.floors[0].id);
  const posts = lineCrewPosts(floor);
  const guides = posts.filter((post) => post.role === "Visitor guide");
  assert.equal(guides.length, 3);
  assert.deepEqual(
    posts.filter((post) => post.assignment),
    [guides[0]],
  );
  const post = guides[0];
  assert.equal(post.assignment, VISITOR_GUIDE);
  const [position] = lineHallOf(site.buildings[0]).rolePosts[post.role];
  assert.deepEqual([post.x, post.z], [position.x, position.z]);
  assert.equal(floor.crew[post.index].section, "visitor-reception");
});

async function receiveHostDecision(journey) {
  assert.equal(journey.state().pass, null);
  for (const name of [
    "Visitor register book",
    "Intercom and telephone set",
    "Visitor waiting sofa",
  ])
    assert.ok(journey.use(name).changed);
  await Promise.resolve();
  assert.ok(journey.use("Reception counter").changed);
  assert.equal(journey.state().pass, null);
}

test("an approved practice visit cannot unlock its destination", async (t) => {
  const [reception] = siteOf("visitor-centre").floors;
  const destination = WORLD.floorAtSection("jute-mill/raw-jute-grading");
  const records = accounts();
  const visitor = records.find((account) => account.username === "weaver");
  visitor.grants = [reception.id];
  const sessions = auth(records, true);
  const server = app(sessions, "public");
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(async () => {
    sessions.close();
    await new Promise((done) => server.close(done));
  });
  const { token } = await sessions.login(
    visitor.username,
    "shuttle-pass",
    "test",
  );
  const get = (path) =>
    fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
      headers: { cookie: `sw_session=${token}` },
    });
  const assertRestricted = async () => {
    const session = await (await get("session")).json();
    assert.deepEqual(session.grants, [reception.id]);
    assert.equal((await get("floors/" + destination.id)).status, 403);
  };
  await assertRestricted();
  assert.equal((await get("floors/" + reception.id)).status, 200);
  let reply;
  const journey = createVisitorCentreJourney({
    visitor: visitor.username,
    askHost() {
      reply = get("visitor-checkin/host").then(async (response) => {
        assert.equal(response.status, 200);
        return (await response.json()).decision;
      });
      return reply;
    },
  });
  journey.use("Security desk");
  journey.use("Intercom and telephone set");
  journey.use("Visitor waiting sofa");
  await reply;
  assert.ok(journey.state().hostReplyReady);
  assert.ok(journey.use("Reception counter").changed);
  assert.ok(journey.use("Visitor pass printer").changed);
  assert.equal(journey.state().pass.floor, destination.code);
  await assertRestricted();
});

test("the practice pass names one planned floor and guide until Security takes it back", async () => {
  let time = arrival;
  const visitor = "amina",
    journey = createVisitorCentreJourney({
      now: () => time,
      askHost: async () => "approved",
      visitor,
    });
  assert.ok(journey.use("Visitor pass printer").blocked);
  await receiveHostDecision(journey);
  assert.ok(journey.use("Visitor pass printer").changed);
  const issued = journey.state();
  const { pass } = issued;
  const floor = WORLD.floorAtSection("jute-mill/raw-jute-grading");
  assert.equal(floor.code, "C2F1");
  assert.deepEqual(pass, {
    id: pass.id,
    visitor,
    issuedAt: arrival,
    floor: floor.code,
    destination: floor.name,
    guide: "Visitor guide 1",
    simulated: true,
    status: "issued",
  });
  assert.match(pass.id, /^TEMP-[0-9A-F]{16}$/);
  assert.equal(issued.records[0].data.visitor, visitor);
  assert.deepEqual(issued.records.at(-1).data.pass, pass);
  assert.throws(() => (pass.visitor = "changed"), TypeError);
  assert.ok(journey.use("Visitor pass printer").blocked);
  assert.deepEqual(journey.state(), issued);

  for (const step of visitorCentreJourneySteps.slice(4, -1)) {
    assert.equal(journey.use(step.name).changed, true, step.name);
    assert.deepEqual(journey.state().pass, pass, step.name);
  }
  const { records } = journey.state();
  const [briefing, dispatch] = ["briefing", "dispatch"].map(
    (id) => records.find((record) => record.id === id).data,
  );
  const handoff = {
    floor: pass.floor,
    destination: pass.destination,
    guide: pass.guide,
    meetingPoint: "Reception waiting area",
    simulated: true,
  };
  assert.equal(VISITOR_GUIDE.meetingPoint, handoff.meetingPoint);
  assert.deepEqual(briefing, {
    ...handoff,
    rules: [
      `Visit only ${floor.code} · ${floor.name}.`,
      "Stay with Visitor guide 1.",
      "Follow marked routes and keep exits clear.",
      "Identify the site alarm signal and muster point before entry.",
      "Report to the designated muster point on alarm.",
    ],
  });
  assert.throws(() => briefing.rules.push("changed"), TypeError);
  assert.deepEqual(dispatch, {
    ...handoff,
    requisition: "simulated",
    pickup: "gate",
    ride: "not booked",
  });
  time = departure;
  assert.ok(journey.use("Security desk").changed);
  const closed = journey.state();
  assert.equal(closed.pass, null);
  assert.deepEqual(closed.records.at(-1).data.pass, {
    ...pass,
    returnedAt: departure,
    status: "returned",
  });
  assert.equal(issued.pass.status, "issued");
  assert.equal(issued.records.at(-1).data.pass.status, "issued");
  assert.ok(journey.use("Security desk").blocked);
  assert.deepEqual(journey.state(), closed);
});

test("visits starting at the same millisecond issue distinct passes and a refusal issues none", async () => {
  const abandoned = new AbortController();
  const approved = (signal) =>
    createVisitorCentreJourney({
      now: () => arrival,
      visitor: "amina",
      askHost: async () => "approved",
      signal,
    });
  const first = approved(abandoned.signal);
  const second = approved();
  const refused = createVisitorCentreJourney({
    now: () => arrival,
    visitor: "aziz",
    askHost: async () => "refused",
  });
  await Promise.all([first, second, refused].map(receiveHostDecision));
  assert.ok(first.use("Visitor pass printer").changed);
  assert.ok(second.use("Visitor pass printer").changed);
  const firstPass = first.state().pass;
  const secondPass = second.state().pass;
  assert.notEqual(firstPass.id, secondPass.id);
  assert.equal(firstPass.issuedAt, secondPass.issuedAt);
  assert.ok(refused.use("Visitor pass printer").blocked);
  assert.ok(refused.use("Security desk").changed);
  assert.equal(refused.state().pass, null);
  assert.ok(refused.state().records.every(({ data }) => !("pass" in data)));
  abandoned.abort();
  assert.equal(first.state().pass, null);
  assert.ok(first.use("Briefing display screen").blocked);
  assert.deepEqual(second.state().pass, secondPass);
});
