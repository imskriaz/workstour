import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WORLD } from "../core/world.js";
import { grantsFrom } from "../core/floor-grants.js";
import { accounts, auth, verifier } from "../server/auth.js";
import { app } from "../server/http.js";
import { memoryRecords } from "../server/records.js";
import { loadConfig } from "../server/config.js";

const jute = WORLD.floorAt("jute-mill/D01/1");
const other = WORLD.floorAt("park/D01/1");
const upper = WORLD.floorAt("woven-garments-washing/D01/2");
const privatePassword = "private-test-word";

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "park-grants-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("qualified grants mix with old floor IDs and report a misplaced address", () => {
  assert.deepEqual(grantsFrom(`2-3,${jute.address} ${jute.id},3`), [
    2,
    3,
    jute.id,
  ]);
  assert.equal(grantsFrom("ALL").length, WORLD.floors.length);
  assert.deepEqual(grantsFrom("none"), []);
  assert.throws(() => grantsFrom("0-3"), /Floors run from 1/);
  assert.throws(() => grantsFrom("jute-mill/d01/2"), /Use a floor address/);
  assert.throws(() => grantsFrom("missing/D01/1"), /Unknown floor address/);
  assert.throws(() => grantsFrom("jute-mill/D99/1"), /Unknown floor address/);
  assert.throws(() => grantsFrom("jute-mill/D01/0"), /Storeys.*run from 1/);
  assert.throws(() => grantsFrom("jute-mill/D01/999"), /Storeys.*run from 1/);
});

test("private accounts resolve mixed grants and the account tool checks them first", (t) => {
  const file = join(tempDir(t), "private-accounts.json");
  const record = {
    username: "existing",
    ...verifier(privatePassword),
    grants: [jute.address, 3, jute.id],
  };
  const original = JSON.stringify([record]);
  writeFileSync(file, original);
  assert.deepEqual(accounts(file)[0].grants, [jute.id, 3]);
  assert.equal(readFileSync(file, "utf8"), original);

  // The tool refuses a wrong address, and works only on the park's database.
  const cli = (spec) =>
    spawnSync(process.execPath, ["server/account.js", "new-user", spec], {
      env: {
        ...process.env,
        PARK_PASSWORD: privatePassword,
        PARK_ENV_FILE: "",
        PARK_DATABASE_URL: "",
      },
      encoding: "utf8",
    });
  assert.match(cli("missing/D01/1").stderr, /Unknown floor address/);
  assert.match(cli(upper.address).stderr, /PARK_DATABASE_URL must give/);

  for (const grant of ["3", "3-4", false, null, [3], 0, "missing/D01/1"]) {
    writeFileSync(file, JSON.stringify([{ ...record, grants: [grant] }]));
    assert.throws(() => accounts(file), /Invalid account file for "existing"/);
  }
});

test("both floor URLs check current grants and admin changes persist after restart", async (t) => {
  const kept = memoryRecords();
  const records = [
    { username: "learner", ...verifier(privatePassword), grants: [upper.id] },
  ];
  let paid = [jute.id];
  const service = auth(records, false, {
    kept,
    paidFloors: () => paid,
    freeFloors: () => [],
  });
  const adminPassword = "admin-test-word";
  const config = loadConfig({
    PARK_ADMIN_PASSWORD: adminPassword,
    PARK_FEATURES: "-jute-grading",
  });
  const server = app(service, "dist", config);
  t.after(async () => {
    service.close();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const accept = (name, body, cookie) =>
    fetch(`${origin}/api/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: cookie ?? "" },
      body: JSON.stringify(body),
    });
  const get = (path, cookie) =>
    fetch(`${origin}/api/${path}`, { headers: { cookie: cookie ?? "" } });
  const cookieOf = (response) =>
    response.headers.get("set-cookie").split(";")[0];
  const login = (username = "learner") =>
    accept("login", { username, password: privatePassword });
  const visitor = cookieOf(await login());
  const admin = cookieOf(
    await accept("admin/login", { password: adminPassword }),
  );
  const edit = (change) =>
    accept("admin/users", { change: "learner", ...change }, admin);
  const floor = (id, cookie = visitor) => get(`floors/${id}`, cookie);

  assert.equal((await floor(jute.address, "")).status, 401);
  const byAddress = await floor(jute.address);
  const byId = await floor(jute.id);
  assert.equal(byAddress.status, 200);
  assert.equal(byId.status, 200);
  const detail = await byAddress.json();
  assert.equal(detail.lessonEnabled, false);
  assert.deepEqual(detail, await byId.json());
  assert.equal((await floor(other.address)).status, 403);
  assert.equal((await floor(other.id)).status, 403);
  assert.equal((await floor("missing/D01/1")).status, 404);
  assert.equal((await floor("jute-mill/D01/999")).status, 404);
  assert.equal((await floor("jute-mill/d01/1")).status, 400);
  paid = [];
  assert.equal((await floor(jute.address)).status, 403);
  assert.equal((await floor(jute.id)).status, 403);

  assert.equal(
    (await edit({ floors: `${jute.address},missing/D01/1` })).status,
    400,
  );
  assert.equal((await floor(jute.address)).status, 403);
  assert.equal((await floor(upper.address)).status, 200);

  const changed = await edit({ floors: `${jute.address},${jute.id}` });
  assert.equal(changed.status, 200);
  assert.deepEqual((await changed.json()).users[0].grants, [jute.id]);
  assert.equal((await floor(upper.address)).status, 403);
  assert.equal((await edit({ package: "student" })).status, 200);
  assert.equal((await floor(jute.address)).status, 200);
  assert.equal((await edit({ floors: "none" })).status, 200);
  assert.equal((await floor(jute.address)).status, 403);

  // A change the database could not keep is not made.
  const { put } = kept.accounts;
  kept.accounts.put = () => Promise.reject(Error("the disk is full"));
  try {
    assert.equal((await edit({ floors: jute.address })).status, 400);
    assert.equal((await floor(jute.address)).status, 403);
    assert.equal(
      (await floor(jute.address, cookieOf(await login()))).status,
      403,
    );
    assert.deepEqual(kept.accounts.all()[0].grants, []);
  } finally {
    kept.accounts.put = put;
  }

  assert.equal((await edit({ floors: jute.address })).status, 200);
  assert.deepEqual(kept.accounts.all()[0].grants, [jute.id]);
  const reloaded = auth(records, false, { kept });
  try {
    const loggedIn = await reloaded.login("learner", privatePassword, "test");
    assert.deepEqual(loggedIn.info.grants, [jute.id]);
  } finally {
    reloaded.close();
  }
});
