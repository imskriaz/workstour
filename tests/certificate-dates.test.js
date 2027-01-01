import assert from "node:assert/strict";
import test from "node:test";
import { SECTOR_CLUSTER } from "../core/visit-clusters.js";
import { computeProfileStats } from "../shared/gamification.js";

const issuedDates = ({ certificates }) =>
  Object.fromEntries(certificates.map(({ id, issuedAt }) => [id, issuedAt]));

test("certificates use the dates of their own milestones", () => {
  const floorDates = Array.from({ length: 27 }, (_, i) => [
    String(i + 1),
    `2025-01-${String(27 - i).padStart(2, "0")}T09:30:00+06:00`,
  ]);
  const stats = computeProfileStats({
    username: "visitor",
    role: "moderator",
    seenFloorIds: [...floorDates.map(([id]) => id), 27, "27"],
    floorDates,
    approvedContributions: 6,
    contributionDates: [14, 9, 2, 10, 25, 7].map(
      (day) => `2025-02-${String(day).padStart(2, "0")}T18:45:00Z`,
    ),
    campuses: [
      { slug: "mill", name: "Mill", floors: [25, 20, 27] },
      { slug: "depot", name: "Depot", floors: [2, 8] },
      { slug: "unfinished", name: "Unfinished", floors: [1, 28] },
    ],
  });

  assert.deepEqual(issuedDates(stats), {
    "explorer-start": "2025-01-01T03:30:00.000Z",
    "explorer-5": "2025-01-05T03:30:00.000Z",
    "explorer-25": "2025-01-25T03:30:00.000Z",
    "contributor-1": "2025-02-02T18:45:00.000Z",
    "contributor-5": "2025-02-14T18:45:00.000Z",
    "moderator-service": null,
    "campus-mill": "2025-01-08T03:30:00.000Z",
    "campus-depot": "2025-01-26T03:30:00.000Z",
  });
  for (const certificate of stats.certificates) {
    assert.equal(certificate.sector, SECTOR_CLUSTER.slug);
  }
});

test("earned certificates with insufficient valid date records have a null issue date", () => {
  const stats = computeProfileStats({
    role: "admin",
    seenFloorIds: Array.from({ length: 25 }, (_, i) => i + 1),
    floorDates: [
      [1, null],
      [2, "invalid"],
    ],
    approvedContributions: 5,
    contributionDates: [null, "invalid"],
    campuses: [{ slug: "mill", name: "Mill", floors: [1, 2] }],
    madeAt: "2024-01-01T00:00:00Z",
    lastSeenAt: "2025-03-31T00:00:00Z",
  });

  assert.deepEqual(issuedDates(stats), {
    "explorer-start": null,
    "explorer-5": null,
    "explorer-25": null,
    "contributor-1": null,
    "contributor-5": null,
    "moderator-service": null,
    "campus-mill": null,
  });
});
