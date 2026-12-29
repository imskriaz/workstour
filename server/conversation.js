import { randomUUID } from "node:crypto";
import { stationCode } from "../core/codes.js";
import { floorDetail } from "./floors.js";
import { FLOORS } from "../shared/campus.js";
import { floorRoom, jobName } from "../shared/workspaces.js";
import { floorRoutes } from "../shared/floor-flow.js";
import { LINKS } from "../shared/process.js";
const official = "https://api.openai.com/v1";
const clean = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\/+$/, "");
const fail = (status, message) => Object.assign(new Error(message), { status });
// The AI service the crew use for open questions and voice. It is set on the
// server, from its environment, and nowhere else: a visitor cannot choose a
// provider, a model or a key.
function config() {
  return {
    base: clean(process.env.PARK_AI_BASE_URL) || official,
    model: process.env.PARK_AI_MODEL || "gpt-4o-mini",
    audioModel: process.env.PARK_AI_TRANSCRIPTION_MODEL || "whisper-1",
    speechModel: process.env.PARK_AI_SPEECH_MODEL || "",
    voice: process.env.PARK_AI_VOICE || "alloy",
  };
}
function connection() {
  const key = process.env.PARK_AI_API_KEY || "";
  return {
    ...config(),
    key,
    enabled: Boolean(key || process.env.PARK_AI_NO_AUTH === "1"),
  };
}
// What the browser is told: whether an AI service is connected. Never its
// address, its models or its key.
export function communicationOptions() {
  return { ai: connection().enabled };
}
const candidate = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
function contact(grants, c) {
  if (!c || !candidate(c.floor, FLOORS.length + 1) || !candidate(c.index, 450))
    throw fail(400, "Unknown crew member.");
  // The floor's guard stands outside its door, so he answers a visitor whose
  // pass does not cover the floor; nobody inside does.
  if (c.floor && !grants.includes(c.floor) && c.job !== "guard")
    throw fail(403, "This floor is locked on your pass.");
  const f = floorDetail(c.floor),
    name = jobName(f, c.job, c.index);
  if (
    !name ||
    (!f && c.job !== "yard") ||
    (f && c.job === "operator" && c.index >= f.equipment.length)
  )
    throw fail(400, "Unknown crew member.");
  const post = c.job === "crew" ? f?.fitOut?.crew[c.index] : null;
  const assignedStation = post
    ? f.fitOut.stations.find(({ key }) => post.station === key)
    : null;
  const station =
    assignedStation?.title ??
    (f && c.job === "operator" ? f.equipment[c.index] : null);
  // In a line hall each crew member is one register role, by index; on a
  // floor several sections share, that role names its own section's band.
  const role =
    f?.programme === "line" && c.job === "crew"
      ? f.crew[c.index]
      : f?.crew?.find((entry) => entry.role === name);
  const band = role?.section && f.bands?.find((b) => b.id === role.section);
  const site = f
    ? band
      ? band.name
      : c.job === "desk"
        ? f.programme === "jute-grading"
          ? "Stack grading desk"
          : floorRoom(f.template).name
        : station || f.name
    : "Campus roads and visitor entrance";
  return {
    f,
    name,
    role,
    site,
    station,
    assignmentCode: assignedStation
      ? stationCode(f.code, assignedStation.id)
      : undefined,
    job: c.job,
    covered: !c.floor || grants.includes(c.floor),
    id: [c.floor, c.job, c.index].join("/"),
  };
}
const labels = new Map([
  ["input", "I receive "],
  ["output", "I release "],
]);
const workQuestion =
  /^(?:who are you|what (?:do you do|(?:is|are) your (?:job|role|dut(?:y|ies)|assignment))|what['’]s your (?:job|role|duty|assignment)|where (?:do you work|are you assigned)|(?:which|what) station (?:do you work at|are you assigned to))(?: here)?[.!?]*$/i;
// What the people who keep the gate and the floor doors say for themselves.
const POST_DUTY = {
  "Gate receptionist":
    "Visitors sign in with me, collect a pass and a safety kit, and hear the safety briefing before going in.",
  "Gate security guard":
    "I check passes, bags and vehicles in and out of this gate and keep the vehicle log.",
};
function localAnswer(q, actor) {
  const { f, name, role, site, station, assignmentCode, job, covered } = actor;
  if (f && job === "guard")
    return (
      "I’m the " +
      name.toLowerCase() +
      " for " +
      f.code +
      ", " +
      f.name +
      ". I check passes at this door, log who and what comes in and out, and keep the exits clear. " +
      (covered
        ? "This floor is on your pass."
        : "This floor is not on your pass, so I cannot let you in.")
    );
  if (!f && POST_DUTY[name])
    return (
      "I’m the " +
      name.toLowerCase() +
      ". " +
      POST_DUTY[name] +
      " Open the map to find a floor or call the campus cart."
    );
  if (!f)
    return (
      "I’m the " +
      name.toLowerCase() +
      ". Open the map to find a floor or call the campus cart. Once aboard, press a building on the map on its screen and the cart drives you there."
    );
  const duty = role?.does;
  if (assignmentCode && duty && workQuestion.test(q.replace(/\s+/g, " ")))
    return `${name} at ${station} (${assignmentCode}). ${duty}.`;
  if (/next|after|where|flow|order|sequence/i.test(q)) {
    if (f.programme === "jute-grading")
      return f.input + ". " + f.explain + " " + f.output + ".";
    if (f.programme === "line" || f.fitOut) return f.explain;
    const routes = floorRoutes(f);
    const route =
      routes.find((r) =>
        r.stages.flat().includes(f.equipment.indexOf(station) + 1),
      ) || routes[0];
    return (
      route.name +
      ". " +
      route.stages
        .map((ids) => ids.map((i) => f.equipment[i - 1]).join(" or "))
        .join(" → ") +
      "."
    );
  }
  for (const [field, label] of labels)
    if (q.toLowerCase().includes(field)) return label + f[field] + ".";
  if (duty) return name + ". " + duty + ". " + f.explain;
  return "I’m the " + name.toLowerCase() + " at " + site + ". " + f.explain;
}
async function request(c, suffix, body, headers, signal) {
  let response;
  try {
    response = await fetch(c.base + suffix, {
      method: "POST",
      redirect: "error",
      headers: {
        ...headers,
        ...(c.key ? { Authorization: "Bearer " + c.key } : {}),
      },
      body,
      signal,
    });
  } catch {
    throw fail(502, "The configured provider could not be reached.");
  }
  if (!response.ok)
    throw fail(
      response.status === 429 ? 429 : 502,
      response.status === 401 || response.status === 403
        ? "The provider rejected the configured key."
        : response.status === 429
          ? "The provider is busy or its usage limit was reached."
          : "The provider rejected the request. Check its model and endpoint.",
    );
  try {
    return await response.json();
  } catch {
    throw fail(502, "The provider returned an unreadable response.");
  }
}
// `ai` is false when the server runs without AI answers: every reply then
// comes from the floor's own notes.
export async function reply(
  state,
  grants,
  payload,
  signal,
  { ai = true } = {},
) {
  const actor = contact(grants, payload.contact),
    q = typeof payload.question === "string" ? payload.question.trim() : "";
  if (!q || q.length > 800)
    throw fail(400, "Enter a question up to 800 characters.");
  const c = connection();
  // A guard at a door the pass does not open gives his own short answer:
  // the floor's notes are for visitors it covers.
  if (!ai || !c.enabled || !actor.covered)
    return { text: localAnswer(q, actor), mode: "floor notes" };
  if (state.busy) throw fail(429, "Please finish the current exchange first.");
  state.busy = true;
  try {
    const { f, name, role, site, station, assignmentCode, id } = actor;
    const context = f
      ? {
          floor: f.code,
          division: f.division,
          room: site,
          station,
          stationCode: assignmentCode,
          received: f.input,
          released: f.output,
          process: f.explain,
          duties: role?.does,
          records: f.records,
          routes:
            f.programme === "jute-grading" || f.programme === "line"
              ? [[f.input, f.explain, f.output]]
              : floorRoutes(f).map((r) => [
                  r.name,
                  ...r.stages.map((stage) =>
                    stage.map((n) => f.equipment[n - 1]),
                  ),
                ]),
          connections: LINKS.filter(
            (e) => e.from === f.id || e.to === f.id,
          ).map((e) => [e.from, e.type, e.to]),
        }
      : {
          site,
          service:
            "Walk the campus, use the atlas, or call a cart and choose a granted floor once aboard.",
        };
    const system =
      "You voice a simulated " +
      name +
      " in a textile park. Use the visitor’s language. Briefly answer as this worker using the supplied floor record. Distinguish simulation from actual site measurements. If you do not know, say so. You can explain the photographed plant processes at a visitor level. You cannot operate machinery, grant access, or provide hazardous maintenance instructions. Floor record " +
      JSON.stringify(context);
    const history = (state.conversations ??= new Map()),
      past = history.get(id) || [];
    const answer = await request(
      c,
      "/chat/completions",
      JSON.stringify({
        model: c.model,
        messages: [
          { role: "system", content: system },
          ...past,
          { role: "user", content: q },
        ],
      }),
      { "Content-Type": "application/json" },
      signal,
    );
    const output = answer.choices?.[0]?.message?.content;
    if (typeof output !== "string" || !output.trim())
      throw fail(502, "The provider returned no spoken or written reply.");
    const text = output.trim().slice(0, 2400);
    history.set(
      id,
      [
        ...past,
        { role: "user", content: q },
        { role: "assistant", content: text },
      ].slice(-6),
    );
    if (history.size > 20) history.delete(history.keys().next().value);
    let speechId;
    if (c.speechModel) {
      const replies = (state.speechReplies ??= new Map());
      speechId = randomUUID();
      replies.set(speechId, text);
      if (replies.size > 20) replies.delete(replies.keys().next().value);
    }
    return { text, mode: "AI crew", voice: Boolean(speechId), speechId };
  } finally {
    state.busy = false;
  }
}
const voiceTypes = new Map([
  ["audio/mpeg", "audio/mpeg"],
  ["audio/mp3", "audio/mpeg"],
  ["audio/wav", "audio/wav"],
  ["audio/x-wav", "audio/wav"],
  ["audio/wave", "audio/wav"],
  ["audio/ogg", "audio/ogg"],
  ["audio/webm", "audio/webm"],
  ["audio/mp4", "audio/mp4"],
  ["audio/aac", "audio/aac"],
  ["audio/flac", "audio/flac"],
  ["audio/x-flac", "audio/flac"],
]);
function binaryVoiceType(audio) {
  if (
    audio.toString("ascii", 0, 4) === "RIFF" &&
    audio.toString("ascii", 8, 12) === "WAVE"
  )
    return "audio/wav";
  if (
    audio.toString("ascii", 0, 3) === "ID3" ||
    (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)
  )
    return "audio/mpeg";
  if (audio.toString("ascii", 0, 4) === "OggS") return "audio/ogg";
  if (audio.toString("ascii", 0, 4) === "fLaC") return "audio/flac";
}
export async function speak(state, speechId, signal) {
  const c = connection(),
    input = state.speechReplies?.get(speechId);
  if (!c.enabled || !c.speechModel || !input)
    throw fail(409, "Ask the crew for a reply with voice enabled.");
  let r;
  try {
    r = await fetch(c.base + "/audio/speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(c.key ? { Authorization: "Bearer " + c.key } : {}),
      },
      redirect: "error",
      body: JSON.stringify({
        model: c.speechModel,
        voice: c.voice,
        input,
        response_format: "mp3",
      }),
      signal,
    });
  } catch {
    throw fail(502, "The voice service could not be reached.");
  }
  if (!r.ok) throw fail(502, "The voice service rejected the model or voice.");
  const declared = r.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase(),
    type = voiceTypes.get(declared);
  if (declared && declared !== "application/octet-stream" && !type) {
    await r.body?.cancel();
    throw fail(502, "The voice service returned an unsupported audio type.");
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of r.body || []) {
      size += chunk.length;
      if (size > 8 * 1024 * 1024)
        throw fail(502, "The voice reply exceeded its size limit.");
      chunks.push(chunk);
    }
  } catch (error) {
    throw error.status
      ? error
      : fail(502, "The voice reply could not be downloaded.");
  }
  const audio = Buffer.concat(chunks, size),
    contentType = type || binaryVoiceType(audio);
  if (!size || !contentType)
    throw fail(502, "The voice service returned no playable audio.");
  return { audio, contentType };
}
export async function transcribe(state, bytes, type, signal) {
  const c = connection();
  if (!c.enabled)
    throw fail(
      503,
      "Voice input needs a configured transcription provider. You can still type.",
    );
  const ext = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
  }[type.split(";")[0]];
  if (!ext || !bytes.length)
    throw fail(415, "Use a supported microphone recording.");
  if (state.recording)
    throw fail(429, "A recording is already being transcribed.");
  state.recording = true;
  try {
    const form = new FormData();
    form.set("model", c.audioModel);
    form.set("file", new Blob([bytes], { type }), "visitor." + ext);
    const result = await request(c, "/audio/transcriptions", form, {}, signal);
    if (typeof result.text !== "string" || !result.text.trim())
      throw fail(422, "No speech was recognized. Try again or type.");
    return { text: result.text.trim().slice(0, 800) };
  } finally {
    state.recording = false;
  }
}
