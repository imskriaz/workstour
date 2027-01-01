import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { packingFor, sendPacked } from "../server/compress.js";
import {
  checkStatusRecord,
  removeStatusTask,
  saveStatusCheck,
  saveStatusTask,
  statusRecord,
  statusRecordProblem,
} from "../server/status-data.js";

async function copyOfRecord(t) {
  const folder = await mkdtemp(join(tmpdir(), "status-record-")),
    file = join(folder, "record.json");
  await copyFile("server/status-record.json", file);
  t.after(() => rm(folder, { recursive: true }));
  return file;
}

test("a saved task is read back at once, without a restart", async (t) => {
  const file = await copyOfRecord(t),
    before = statusRecord(file).tasks.length;
  saveStatusTask(
    { id: "a-new-task", title: "New", detail: "Detail", milestone: "delivery" },
    file,
  );
  const added = statusRecord(file).tasks.at(-1);
  assert.equal(statusRecord(file).tasks.length, before + 1);
  assert.equal(added.status, "queued");
  assert.match(added.date, /^\d{1,2} \w+ \d{4}$/);
  saveStatusTask({ id: "a-new-task", status: "built" }, file);
  const changed = statusRecord(file).tasks.at(-1);
  assert.equal(changed.status, "built");
  assert.equal(changed.title, "New", "fields not given are kept");
  removeStatusTask("a-new-task", file);
  assert.equal(statusRecord(file).tasks.length, before);
});

test("a broken change by hand keeps the last good record and says what is wrong", async (t) => {
  const file = await copyOfRecord(t),
    text = await readFile(file, "utf8"),
    good = statusRecord(file);
  await writeFile(file, text.slice(0, -40));
  assert.equal(statusRecord(file), good);
  assert.match(statusRecordProblem(), /newest change is not shown/);
  await writeFile(file, text + "\n");
  assert.deepEqual(statusRecord(file), good);
  assert.equal(statusRecordProblem(), "");
});

test("a record that breaks a rule is refused and the file is left alone", async (t) => {
  const file = await copyOfRecord(t),
    text = await readFile(file, "utf8");
  assert.throws(
    () => saveStatusTask({ id: "half" }, file),
    /task "half" title is missing/,
  );
  assert.throws(
    () => saveStatusTask({ id: "release", status: "done" }, file),
    /status must be one of/,
  );
  assert.throws(() => removeStatusTask("nowhere", file), /no Status task/);
  assert.equal(await readFile(file, "utf8"), text);
  const twice = structuredClone(statusRecord(file));
  twice.tasks.push(twice.tasks[0]);
  assert.throws(() => checkStatusRecord(twice), /listed twice/);
});

test("the newest check of a name stands first and replaces the older one", async (t) => {
  const file = await copyOfRecord(t),
    { checks } = statusRecord(file);
  saveStatusCheck(
    { check: checks.at(-1).check, result: "Again", report: "tests" },
    file,
  );
  const after = statusRecord(file).checks;
  assert.equal(after.length, checks.length);
  assert.equal(after[0].result, "Again");
});

test("answers are packed for the browser and not sent twice", async (t) => {
  assert.equal(packingFor({ headers: {} }), null);
  assert.equal(
    packingFor({ headers: { "accept-encoding": "gzip, br;q=0" } }),
    "gzip",
  );
  const text = "campus ".repeat(1000);
  let made = 0;
  const server = createServer((req, res) =>
    sendPacked(req, res, {
      headers: { "Content-Type": "text/plain" },
      body: () => (made++, text),
      key: "test-answer",
      tag: "one",
    }),
  );
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => server.close());
  const { port } = server.address(),
    { get } = await import("node:http"),
    ask = (headers) =>
      new Promise((done, failed) =>
        get({ port, host: "127.0.0.1", headers }, async (res) => {
          const parts = [];
          for await (const part of res) parts.push(part);
          done({ res, bytes: Buffer.concat(parts) });
        }).on("error", failed),
      );
  const packed = await ask({ "Accept-Encoding": "br" });
  assert.equal(packed.res.headers["content-encoding"], "br");
  assert.ok(packed.bytes.length < text.length / 10);
  assert.equal(brotliDecompressSync(packed.bytes).toString(), text);
  await ask({ "Accept-Encoding": "br" });
  assert.equal(made, 1, "made once for everyone");
  const zipped = await ask({ "Accept-Encoding": "gzip" });
  assert.equal(gunzipSync(zipped.bytes).toString(), text);
  const plain = await ask({});
  assert.equal(plain.bytes.toString(), text);
  const again = await ask({ "If-None-Match": packed.res.headers.etag });
  assert.equal(again.res.statusCode, 304);
  assert.equal(again.bytes.length, 0);
});
