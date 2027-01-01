import {
  browserPath,
  screenPoint,
  turnTo,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { app } from "../server/http.js";
import { accounts, auth } from "../server/auth.js";

const question = "Where is the cart?";
const answer = "Choose Call the cart on the map and board at the pickup.";
const questionFile = fileURLToPath(
  new URL("./fixtures/crew-question.wav", import.meta.url),
);
const replyAudio = readFileSync(
  new URL("./fixtures/crew-reply.wav", import.meta.url),
);
const out = resolve("test-results");
const result = { checks: [], errors: [], requests: [] };
let uploadedAudio;
const fixture = createServer(async (req, res) => {
  const path = req.url;
  try {
    assert.equal(req.headers.authorization, undefined);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const data = Buffer.concat(chunks);
    res.setHeader("Content-Type", "application/json");
    if (path === "/v1/audio/transcriptions") {
      const multipart = await new Response(data, {
        headers: { "Content-Type": req.headers["content-type"] },
      }).formData();
      const file = multipart.get("file");
      assert.ok(file instanceof File);
      assert.match(file.type, /^audio\//);
      assert.equal(multipart.get("model"), "audit-asr");
      uploadedAudio = Buffer.from(await file.arrayBuffer());
      result.requests.push({
        path,
        type: file.type,
        audioBytes: uploadedAudio.length,
        transcript: question,
      });
      res.end(JSON.stringify({ text: question }));
    } else if (path === "/v1/chat/completions") {
      const { model, messages } = JSON.parse(data);
      assert.equal(model, "audit-chat");
      assert.equal(messages.at(-1).content, question);
      assert.match(messages[0].content, /visitor liaison/i);
      result.requests.push({
        path,
        question: messages.at(-1).content,
        reply: answer,
      });
      res.end(JSON.stringify({ choices: [{ message: { content: answer } }] }));
    } else if (path === "/v1/audio/speech") {
      const speech = JSON.parse(data);
      assert.deepEqual(speech, {
        model: "audit-tts",
        voice: "audit-voice",
        input: answer,
        response_format: "mp3",
      });
      result.requests.push({
        path,
        input: speech.input,
        returnedType: "audio/x-wav",
        audioBytes: replyAudio.length,
      });
      res.setHeader("Content-Type", "audio/x-wav; codec=pcm");
      res.end(replyAudio);
    } else {
      throw Error("Unexpected fixture request " + path);
    }
  } catch (error) {
    result.errors.push(error.message);
    res.writeHead(500);
    res.end();
  }
});
const start = (server) =>
  new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = (server) => "http://127.0.0.1:" + server.address().port;
const passes = auth(accounts(), true),
  // The audits' own build, which can open the campus the liaison below is on.
  server = app(passes, resolve(process.env.PARK_FILES || "dist-audit"));
let browser;
try {
  mkdirSync(out, { recursive: true });
  await start(fixture);
  delete process.env.PARK_AI_API_KEY;
  Object.assign(process.env, {
    PARK_AI_BASE_URL: url(fixture) + "/v1",
    PARK_AI_NO_AUTH: "1",
    PARK_AI_MODEL: "audit-chat",
    PARK_AI_TRANSCRIPTION_MODEL: "audit-asr",
    PARK_AI_SPEECH_MODEL: "audit-tts",
    PARK_AI_VOICE: "audit-voice",
  });
  await start(server);
  const executablePath = browserPath();
  browser = await chromium.launch({
    executablePath,
    ignoreDefaultArgs: ["--mute-audio"],
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-audio-capture=" + questionFile,
    ],
  });
  const context = await browser.newContext({
    permissions: ["microphone"],
    viewport: { width: 1024, height: 680 },
  });
  await context.addInitScript(() => {
    window.crewAudioEvents = [];
    for (const name of ["playing", "ended"]) {
      document.addEventListener(
        name,
        ({ target }) => {
          if (
            !(target instanceof HTMLAudioElement) ||
            !target.closest("#crew-radio")
          )
            return;
          window.crewAudioEvents.push({
            name,
            seconds: target.currentTime,
            duration: target.duration,
            muted: target.muted,
            volume: target.volume,
          });
        },
        true,
      );
    }
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => result.errors.push(error.message));
  await page.goto(url(server) + "/?campus=park");
  await logOutFromLanding(page);
  await page.locator("#open-signin").click();
  await page.locator("#username").fill("visitor");
  await page.locator("#password").fill("loom-pass");
  await page.locator("#enter").click();
  await enterPark(page);
  await page.waitForFunction(
    () => {
      const state = document.querySelector("#world canvas")?.dataset.telemetry;
      return state && JSON.parse(state).avatarReady;
    },
    null,
    { timeout: 45000 },
  );
  // Face a little past the gate liaison, so the click is off centre.
  const liaison = [-92.4, 1.31, 96.6];
  await turnTo(page, liaison[0] + 0.6, liaison[2]);
  await page.mouse.click(...(await screenPoint(page, ...liaison)));
  const terminal = page.locator("#crew-radio");
  const mic = terminal.locator(".radio-mic"),
    status = terminal.locator(".radio-status");
  await terminal.waitFor({ state: "visible", timeout: 8000 });
  assert.equal(await terminal.locator("strong").innerText(), "Visitor liaison");
  const speechResponse = page.waitForResponse((response) =>
    response.url().endsWith("/api/crew/speech"),
  );
  await mic.click();
  await terminal.getByText("Finish", { exact: true }).waitFor();
  await page.waitForTimeout(2700);
  await mic.click();
  await terminal.getByText(question, { exact: false }).waitFor();
  await terminal.getByText(answer, { exact: false }).waitFor();
  const response = await speechResponse;
  assert.equal(response.status(), 200);
  assert.equal(response.headers()["content-type"], "audio/wav");
  assert.deepEqual(await response.body(), replyAudio);
  await page.waitForFunction(() =>
    /^(Crew reply played|Voice reply ready)$/.test(
      document.querySelector(".radio-status").textContent,
    ),
  );
  if ((await status.innerText()) === "Voice reply ready")
    await terminal.getByRole("button", { name: "Play reply" }).click();
  await terminal.getByText("Crew reply played", { exact: true }).waitFor();
  result.playback = await page.evaluate(() => window.crewAudioEvents);
  assert.deepEqual(
    result.playback.map((event) => event.name),
    ["playing", "ended"],
  );
  assert.ok(result.playback.every((event) => !event.muted && event.volume > 0));
  assert.ok(
    result.playback[1].seconds > 2 &&
      Math.abs(result.playback[1].seconds - result.playback[1].duration) < 0.1,
  );
  assert.equal(await terminal.locator("audio").count(), 0);

  result.microphone = await page.evaluate(async (base64) => {
    const context = new OfflineAudioContext(1, 1, 48000);
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const decoded = await context.decodeAudioData(bytes.buffer);
    let peak = 0;
    for (const sample of decoded.getChannelData(0))
      peak = Math.max(peak, Math.abs(sample));
    return { seconds: decoded.duration, peak };
  }, uploadedAudio.toString("base64"));
  assert.ok(result.microphone.seconds > 1.5 && result.microphone.peak > 0.01);
  result.checks.push(
    "An off-centre click selected the visitor liaison. Chromium captured and decoded a spoken WAV fixture through its fake microphone and MediaRecorder.",
  );
  result.checks.push(
    "The local provider fixture supplied the transcript, received it as the chat question, and returned the matching spoken reply. Chromium played the unmuted reply to its end.",
  );
  assert.deepEqual(
    result.requests.map((r) => r.path),
    ["/v1/audio/transcriptions", "/v1/chat/completions", "/v1/audio/speech"],
  );
  await page.screenshot({ path: resolve(out, "crew-voice.png") });

  delete process.env.PARK_AI_NO_AUTH;
  await terminal.getByRole("button", { name: "Read replies aloud" }).click();
  await terminal.locator("input").fill("How do I get to a floor?");
  await terminal.locator("input").press("Enter");
  await terminal.getByText("From the floor notes", { exact: true }).waitFor();
  assert.match(
    await terminal.locator(".radio-history").innerText(),
    /call the campus cart/i,
  );
  assert.equal(result.requests.length, 3);
  result.checks.push(
    "With provider access disabled, a typed question received the floor-note answer without a provider request.",
  );
  await terminal.getByRole("button", { name: "End conversation" }).click();
  await terminal.waitFor({ state: "hidden" });
  assert.deepEqual(result.errors, []);
  result.result = "passed";
} catch (error) {
  result.result = "failed";
  result.failure = error.message;
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  passes.close();
  server.closeAllConnections();
  server.close();
  fixture.closeAllConnections();
  fixture.close();
  writeFileSync(
    resolve(out, "crew-voice.json"),
    JSON.stringify(result, null, 2),
  );
}
