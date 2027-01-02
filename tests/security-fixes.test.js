import test from "node:test";
import assert from "node:assert/strict";
import { accounts, auth } from "../server/auth.js";
import {
  cleanUpload,
  createPlatformSettings,
  createRateLimiter,
  decodedDataUrlBytes,
} from "../server/community-routes.js";
import { canAccessGroup } from "../server/community-hub-routes.js";
import { isStaticAssetPath } from "../server/static-file.js";
import { createStatusReader } from "../server/status.js";
import { memoryRecords } from "../server/records.js";
import {
  UPLOAD_LIMIT_BYTES,
  UPLOAD_LIMIT_TEXT,
} from "../shared/upload-limit.js";

const IMAGE_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const imageOf = (bytes) =>
  `data:image/png;base64,${Buffer.alloc(bytes).toString("base64")}`;

test("removed signup names stay tombstoned", async () => {
  const service = auth(accounts(), false, { kept: memoryRecords() });
  try {
    const made = await service.register(
      {
        username: "reusable-name",
        password: "a-good-password",
        name: "A Visitor",
        email: "visitor@example.com",
        phone: "01712345678",
      },
      "signup-ip",
    );
    assert.equal(made.status, 200);
    await service.remove("reusable-name");
    const reused = await service.register(
      {
        username: "reusable-name",
        password: "another-password",
        name: "A Different Visitor",
        email: "different@example.com",
        phone: "01712345679",
      },
      "another-ip",
    );
    assert.equal(reused.status, 409);
  } finally {
    service.close();
  }
});

test("private group access is limited to members and moderators", () => {
  const group = {
    owner: "owner",
    moderators: ["moderator"],
    members: ["member"],
    visibility: "private",
  };
  assert.equal(
    canAccessGroup({ ...group, visibility: "public" }, "anyone"),
    true,
  );
  assert.equal(canAccessGroup(group, "member"), true);
  assert.equal(canAccessGroup(group, "moderator"), true);
  assert.equal(canAccessGroup(group, "outsider"), false);
  assert.equal(canAccessGroup(group, "outsider", true), true);
  assert.equal(
    canAccessGroup({ ...group, visibility: undefined }, "anyone"),
    true,
  );
});

test("public platform settings omit the provider endpoint and model", () => {
  const settings = createPlatformSettings(memoryRecords().settings);
  assert.equal(typeof settings.get().aiEndpoint, "string");
  assert.equal("aiEndpoint" in settings.public(), false);
  assert.equal("aiModel" in settings.public(), false);
});

test("rate limits are independent by route", () => {
  const limit = createRateLimiter({ limit: 1, windowMs: 60_000 });
  limit("same-ip", "feedback");
  assert.throws(() => limit("same-ip", "feedback"), /Too many submissions/);
  assert.doesNotThrow(() => limit("same-ip", "support"));
});

test("upload limits are measured after base64 decoding", () => {
  const accepted = imageOf(UPLOAD_LIMIT_BYTES);
  assert.equal(decodedDataUrlBytes(accepted), UPLOAD_LIMIT_BYTES);
  assert.equal(cleanUpload(accepted, "Image", IMAGE_RE), accepted);
  assert.throws(
    () => cleanUpload(imageOf(UPLOAD_LIMIT_BYTES + 1), "Image", IMAGE_RE),
    new RegExp(`${UPLOAD_LIMIT_TEXT} limit`),
  );
});

test("webp is treated as a static asset", () => {
  assert.equal(isStaticAssetPath("/logo-3d.webp"), true);
  assert.equal(isStaticAssetPath("/logo-3d.webp.bak"), false);
});

test("status snapshots are reused during the short polling window", async () => {
  let snapshots = 0;
  let liveReads = 0;
  let clock = 1000;
  const read = createStatusReader({
    keepMs: 25,
    now: () => clock,
    readSnapshot: async () => {
      snapshots++;
      return { revision: `r${snapshots}` };
    },
    readLive: async () => ({ live: ++liveReads }),
  });
  const first = await read();
  assert.equal(first.revision, "r1");
  assert.deepEqual(first.live, { live: 1 });
  assert.match(first.tag, /^[a-f0-9]{20}$/);
  const second = await read();
  assert.equal(second.revision, "r1");
  assert.equal(snapshots, 1);
  assert.equal(liveReads, 2);
  clock += 25;
  assert.equal((await read()).revision, "r2");
  assert.equal(snapshots, 2);
});
