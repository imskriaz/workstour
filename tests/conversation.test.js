import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { WORLD } from "../core/world.js";
import {
  communicationOptions,
  reply,
  transcribe,
  speak,
} from "../server/conversation.js";
import { floorDetail } from "../server/floors.js";

const cutting = floorDetail(WORLD.floorAtSection("knit-composite/cutting").id);

test("session-scoped crew communication honours grants, compatible chat and microphone endpoints", async (t) => {
  const seen = [],
    audio = await readFile(
      new URL("../tools/fixtures/crew-reply.wav", import.meta.url),
    );
  let speechType = "audio/x-wav; codec=pcm",
    speechBody = audio;
  const provider = createServer(async (req, res) => {
    let chunks = [];
    for await (const part of req) chunks.push(part);
    seen.push({
      path: req.url,
      token: req.headers.authorization,
      body: Buffer.concat(chunks).toString(),
    });
    if (req.url.endsWith("/speech")) {
      res.setHeader("Content-Type", speechType);
      res.end(speechBody);
      return;
    }
    res.setHeader("Content-Type", "application/json");
    const answer =
      seen.length === 1
        ? "Ask at the bale receipt desk."
        : "Then check the bale record.";
    res.end(
      JSON.stringify(
        req.url.endsWith("/transcriptions")
          ? { text: "How is the fabric packed?" }
          : { choices: [{ message: { content: answer } }] },
      ),
    );
  });
  await new Promise((done) => provider.listen(0, "127.0.0.1", done));
  t.after(() => provider.close());
  const base = "http://127.0.0.1:" + provider.address().port + "/v1";
  // The service is set on the server, through its environment.
  const service = {
    PARK_AI_BASE_URL: base,
    PARK_AI_MODEL: "test-chat",
    PARK_AI_TRANSCRIPTION_MODEL: "test-asr",
    PARK_AI_SPEECH_MODEL: "test-tts",
    PARK_AI_VOICE: "test-voice",
    PARK_AI_API_KEY: "local-fixture",
  };
  const original = Object.fromEntries(
    Object.keys(service).map((name) => [name, process.env[name]]),
  );
  Object.assign(process.env, service);
  t.after(() => {
    for (const [name, value] of Object.entries(original))
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
  });
  const state = {},
    actor = { floor: 1, job: "desk", index: 0 },
    question = "What comes in here?";
  assert.deepEqual(
    communicationOptions(),
    { ai: true },
    "the browser learns only that a service is connected",
  );
  await assert.rejects(
    reply(state, [2], { contact: actor, question }),
    (e) => e.status === 403,
  );
  assert.equal(seen.length, 0);
  const first = await reply(state, [1], { contact: actor, question });
  const second = await reply(state, [1], {
    contact: actor,
    question: "And next?",
  });
  assert.equal(first.mode, "AI crew");
  assert.equal(first.voice, true);
  assert.notEqual(first.speechId, second.speechId);
  const messages = JSON.parse(seen[1].body).messages;
  assert.equal(seen[0].path, "/v1/chat/completions");
  for (const call of seen)
    assert.equal(Object.hasOwn(JSON.parse(call.body), "temperature"), false);
  assert.equal(messages.length, 4);
  assert.ok(
    messages[0].content.includes("Stores clerk") &&
      messages[0].content.includes("Traversing bale plucker"),
  );
  assert.ok(!messages.some((m) => m.content.includes("local-fixture")));
  assert.equal(seen[0].token, "Bearer local-fixture");
  assert.equal(
    (
      await transcribe(
        state,
        Buffer.from("test-audio"),
        "audio/webm;codecs=opus",
      )
    ).text,
    "How is the fabric packed?",
  );
  assert.equal(seen[2].path, "/v1/audio/transcriptions");
  assert.match(seen[2].body, /test-asr/);
  assert.ok(!JSON.stringify(communicationOptions()).includes("local-fixture"));
  await assert.rejects(speak({}, first.speechId), (e) => e.status === 409);
  assert.deepEqual(await speak(state, first.speechId), {
    audio,
    contentType: "audio/wav",
  });
  assert.equal(seen[3].path, "/v1/audio/speech");
  assert.deepEqual(JSON.parse(seen[3].body), {
    model: "test-tts",
    voice: "test-voice",
    input: first.text,
    response_format: "mp3",
  });
  speechType = "application/octet-stream";
  assert.deepEqual(await speak(state, second.speechId), {
    audio,
    contentType: "audio/wav",
  });
  speechType = "application/json";
  speechBody = Buffer.from('{"error":"unavailable"}');
  await assert.rejects(speak(state, second.speechId), (e) => e.status === 502);
  process.env.PARK_AI_SPEECH_MODEL = "";
  await assert.rejects(speak(state, first.speechId), (e) => e.status === 409);
  assert.equal(
    (await reply(state, [1], { contact: actor, question })).voice,
    false,
  );

  for (const [index, stationCode] of [
    [3, "C8F21E3"],
    [4, "C8F21E4"],
  ]) {
    const result = await reply(state, [cutting.id], {
      contact: { floor: cutting.id, job: "crew", index },
      question: "What do you do?",
    });
    assert.equal(result.mode, "AI crew");
    const { messages } = JSON.parse(seen.at(-1).body);
    const record = JSON.parse(messages[0].content.split("Floor record ")[1]);
    assert.equal(messages.length, 2, "each post has its own exchange");
    assert.equal(record.stationCode, stationCode);
    assert.equal(record.station, "Straight knife cutter");
    assert.equal(record.duties, "Cuts plies on the knife machines");
  }
});

test("the floor guard answers at his door whether or not the pass opens it", async () => {
  const guard = { floor: 3, job: "guard", index: 0 },
    question = "Can I go in?";
  // He stands outside the door: a pass without the floor still reaches him,
  // and his answer says so, from the floor's notes and not the AI service.
  const away = await reply({}, [1], { contact: guard, question }, undefined, {
    ai: false,
  });
  assert.equal(away.mode, "floor notes");
  assert.match(away.text, /^I’m the floor security guard for C0F3,/);
  assert.match(away.text, /not on your pass, so I cannot let you in/);
  const inside = await reply({}, [3], { contact: guard, question }, undefined, {
    ai: false,
  });
  assert.match(inside.text, /This floor is on your pass\./);
  // Anyone else on that floor stays out of reach without the pass.
  await assert.rejects(
    reply({}, [1], { contact: { ...guard, job: "desk" }, question }),
    (e) => e.status === 403,
  );
});

test("on a floor several sections share, each crew member speaks for their own band", async () => {
  const shed = floorDetail(WORLD.floorAtSection("spinning/ring-spinning").id);
  const last = shed.crew.length - 1,
    role = shed.crew[last],
    band = shed.bands.find((b) => b.id === role.section);
  assert.notEqual(band.id, shed.bands[0].id);
  const answer = await reply(
    {},
    [shed.id],
    {
      contact: { floor: shed.id, job: "crew", index: last },
      question: "What do you do?",
    },
    undefined,
    { ai: false },
  );
  assert.ok(answer.text.includes(band.name), answer.text);
  if (role.does) assert.ok(answer.text.includes(role.does), answer.text);
});

test("each cutting worker names their registered role, duty and installed station", async () => {
  const assignments = [
    ["Cutting master", "Cutting table, about 2 m wide", "C8F21E14"],
    ["Cutter man", "Automatic CNC cutter (Lectra Vector iX type)", "C8F21E1"],
    ["Cutter man", "Band knife cutter", "C8F21E2"],
    ["Cutter man", "Straight knife cutter", "C8F21E3"],
    ["Cutter man", "Straight knife cutter", "C8F21E4"],
    ["Marker man", "Cutting table, about 2 m wide", "C8F21E12"],
    [
      "Cutter helper",
      "Automatic CNC cutter (Lectra Vector iX type)",
      "C8F21E1",
    ],
    ["Cutter helper", "Cutting table, about 2 m wide", "C8F21E13"],
  ];
  assert.equal(cutting.fitOut.crew.length, assignments.length);
  for (const [index, [role, station, code]] of assignments.entries()) {
    const duty = cutting.crew.find((entry) => entry.role === role).does;
    const result = await reply(
      {},
      [cutting.id],
      {
        contact: { floor: cutting.id, job: "crew", index },
        question: "What do you do?",
      },
      undefined,
      { ai: false },
    );
    assert.deepEqual(result, {
      text: `${role} at ${station} (${code}). ${duty}.`,
      mode: "floor notes",
    });
  }
});

test("cutting crew distinguish the location of their post from material flow", async () => {
  const contact = { floor: cutting.id, job: "crew", index: 2 };
  const ask = (question, grants = [cutting.id], actor = contact) =>
    reply({}, grants, { contact: actor, question }, undefined, { ai: false });
  assert.match((await ask("Where do you work?")).text, /C8F21E2/);
  assert.match((await ask("Who are you?")).text, /C8F21E2/);
  assert.equal(
    (await ask("Where do cut panels go next?")).text,
    cutting.explain,
  );
  assert.equal(
    (await ask("What is the input?")).text,
    `I receive ${cutting.input}.`,
  );
  assert.equal(
    (await ask("What is the output?")).text,
    `I release ${cutting.output}.`,
  );
  assert.equal(
    (await ask("Tell me about cutting.")).text,
    `Cutter man. Cuts plies on the knife machines. ${cutting.explain}`,
  );
  await assert.rejects(
    ask("What do you do?", []),
    (error) => error.status === 403,
  );
  await assert.rejects(
    ask("What do you do?", [cutting.id], { ...contact, index: 8 }),
    (error) => error.status === 400,
  );
  const guard = { ...contact, job: "guard", index: 0 };
  assert.match(
    (await ask("What do you do?", [], guard)).text,
    /not on your pass/,
  );
});
