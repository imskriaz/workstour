import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ROLE,
  ROLES,
  canModerate,
  cleanRole,
  roleOf,
} from "../core/identity.js";
import {
  POINTS,
  buildVerifyId,
  computeProfileStats,
  rankOf,
  summarizeLeaderboard,
} from "../shared/gamification.js";

test("roles validate strictly and grant moderation only to moderator/admin", () => {
  assert.deepEqual(ROLES, ["visitor", "moderator", "admin"]);
  assert.equal(DEFAULT_ROLE, "visitor");
  assert.equal(cleanRole("Moderator"), "moderator");
  assert.equal(cleanRole(undefined), "visitor");
  assert.throws(() => cleanRole("owner"), /Unknown role/);
  assert.equal(roleOf({ username: "a", role: "admin" }), "admin");
  assert.equal(roleOf({ username: "b", role: "unknown" }), "visitor");
  assert.equal(canModerate("visitor"), false);
  assert.equal(canModerate("moderator"), true);
  assert.equal(canModerate({ role: "admin" }), true);
});

test("points, ranks, targets and deterministic certificates compute accurately", () => {
  const sampleCampus = [
    { id: 1, slug: "demo-mill", name: "Demo Mill", floors: [10, 11] },
  ];
  const stats = computeProfileStats({
    username: "alice",
    displayName: "Alice Rahman",
    role: "moderator",
    seenFloorIds: [10, 11, 10], // deduplicated to 2
    approvedContributions: 2,
    pendingContributions: 1,
    communityPosts: 3,
    madeAt: "2026-12-01T00:00:00.000Z",
    campuses: sampleCampus,
  });

  assert.equal(stats.metrics.floorsSeen, 2);
  assert.equal(stats.campusesCompleted.length, 1);
  // Earned certs: explorer-start, contributor-1, moderator-service, campus-demo-mill
  const certIds = stats.certificates.map((c) => c.id).sort();
  assert.deepEqual(certIds, [
    "campus-demo-mill",
    "contributor-1",
    "explorer-start",
    "moderator-service",
  ]);
  for (const c of stats.certificates) {
    assert.match(c.verifyId, /^WT-CERT-[0-9A-F]{10}$/);
    assert.equal(c.verifyId, buildVerifyId("alice", c.id));
  }
  // Check exact breakdown math
  assert.equal(stats.breakdown.floors, 2 * POINTS.floorVisit);
  assert.equal(stats.breakdown.campuses, POINTS.campusComplete);
  assert.equal(stats.breakdown.contributions, 2 * POINTS.approvedEdit);
  assert.equal(stats.breakdown.discussions, 3 * POINTS.communityPost);
  assert.equal(stats.breakdown.certificates, 4 * POINTS.certificate);
  assert.equal(
    stats.points,
    Object.values(stats.breakdown).reduce((a, b) => a + b, 0),
  );
  assert.equal(stats.rank.id, "technician");
  assert.equal(stats.targets.find((t) => t.id === "first-floor").done, true);
  assert.equal(stats.targets.find((t) => t.id === "five-floors").done, false);
  assert.equal(
    stats.targets.find((t) => t.id === "community-voice").done,
    true,
  );
});

test("rankOf handles zero, boundaries and top tier cleanly", () => {
  assert.equal(rankOf(0).id, "explorer");
  assert.equal(rankOf(0).pointsToNext, 100);
  assert.equal(rankOf(100).id, "apprentice");
  assert.equal(rankOf(2500).id, "architect");
  assert.equal(rankOf(9000).nextRank, null);
  assert.equal(rankOf(9000).progressPct, 100);
});

test("summarizeLeaderboard orders by points, certificates, contributions, then name", () => {
  const board = summarizeLeaderboard([
    {
      username: "zara",
      points: 100,
      certificatesCount: 1,
      approvedContributions: 0,
    },
    {
      username: "amir",
      points: 100,
      certificatesCount: 1,
      approvedContributions: 0,
    },
    {
      username: "nina",
      points: 250,
      certificatesCount: 2,
      approvedContributions: 1,
    },
  ]);
  assert.deepEqual(
    board.map((r) => [r.position, r.username]),
    [
      [1, "nina"],
      [2, "amir"],
      [3, "zara"],
    ],
  );
});
