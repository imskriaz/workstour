// Pure gamification, points, ranks, targets and certificate logic shared by
// the server, browser pages and tests. Zero Node-only imports.
import { SECTOR_CLUSTER } from "../core/visit-clusters.js";
import { PUBLIC_CAMPUSES } from "./campus.js";
import { canModerate } from "../core/identity.js";

export const POINTS = Object.freeze({
  floorVisit: 10,
  campusComplete: 100,
  approvedEdit: 50,
  communityPost: 5,
  certificate: 75,
});

export const RANKS = Object.freeze([
  Object.freeze({ id: "explorer", label: "Explorer", min: 0, tier: 1 }),
  Object.freeze({ id: "apprentice", label: "Apprentice", min: 100, tier: 2 }),
  Object.freeze({
    id: "analyst",
    label: "Line Analyst",
    min: 250,
    tier: 3,
  }),
  Object.freeze({
    id: "technician",
    label: "Master Technician",
    min: 600,
    tier: 4,
  }),
  Object.freeze({
    id: "fellow",
    label: "Industrial Fellow",
    min: 1200,
    tier: 5,
  }),
  Object.freeze({
    id: "architect",
    label: "Cluster Architect",
    min: 2500,
    tier: 6,
  }),
]);

export const TARGET_DEFS = Object.freeze([
  Object.freeze({
    id: "first-floor",
    title: "First Floor Step",
    description: "Inspect at least 1 factory floor inside the park.",
    metric: "floorsSeen",
    goal: 1,
    rewardPts: 20,
    badge: "STEP",
  }),
  Object.freeze({
    id: "five-floors",
    title: "Five-Floor Inspector",
    description: "Walk and inspect 5 distinct factory floors.",
    metric: "floorsSeen",
    goal: 5,
    rewardPts: 50,
    badge: "INSP",
  }),
  Object.freeze({
    id: "twenty-five-floors",
    title: "Senior Floor Auditor",
    description: "Explore 25 distinct floors across campuses.",
    metric: "floorsSeen",
    goal: 25,
    rewardPts: 150,
    badge: "AUDT",
  }),
  Object.freeze({
    id: "campus-complete",
    title: "Campus Finisher",
    description: "Complete every floor in at least 1 campus.",
    metric: "campusesCompleted",
    goal: 1,
    rewardPts: 100,
    badge: "CMP1",
  }),
  Object.freeze({
    id: "first-contribution",
    title: "Verified Contributor",
    description: "Have 1 Library edit, suggestion or upload approved.",
    metric: "approvedContributions",
    goal: 1,
    rewardPts: 50,
    badge: "WIKI",
  }),
  Object.freeze({
    id: "five-contributions",
    title: "Engineering Curator",
    description: "Have 5 Library contributions approved by moderators.",
    metric: "approvedContributions",
    goal: 5,
    rewardPts: 150,
    badge: "CUR5",
  }),
  Object.freeze({
    id: "community-voice",
    title: "Community Voice",
    description: "Post 3 approved discussions, suggestions or media notes.",
    metric: "communityPosts",
    goal: 3,
    rewardPts: 25,
    badge: "VOIC",
  }),
]);

export const CERTIFICATE_CATALOG = Object.freeze([
  Object.freeze({
    id: "explorer-start",
    category: "Visit",
    title: "First Steps Industrial Explorer",
    criteria: "Visit at least 1 factory floor in Works Tour.",
    earned: "For visiting a first factory floor in Works Tour.",
    after: Object.freeze({ floors: 1 }),
    threshold: (s) => s.floorsSeen >= 1,
  }),
  Object.freeze({
    id: "explorer-5",
    category: "Visit",
    title: "Five-Floor Operations Specialist",
    criteria: "Visit 5 distinct factory floors.",
    earned: "For visiting five different factory floors.",
    after: Object.freeze({ floors: 5 }),
    threshold: (s) => s.floorsSeen >= 5,
  }),
  Object.freeze({
    id: "explorer-25",
    category: "Visit",
    title: "Senior Industrial Floor Inspector",
    criteria: "Visit 25 distinct factory floors across the cluster.",
    earned: "For visiting 25 different factory floors across the park.",
    after: Object.freeze({ floors: 25 }),
    threshold: (s) => s.floorsSeen >= 25,
  }),
  Object.freeze({
    id: "contributor-1",
    category: "Contribution",
    title: "Verified Library Contributor",
    criteria: "Author 1 approved Library edit, suggestion or media entry.",
    earned:
      "For a Library edit, suggestion or photo that was reviewed and approved.",
    after: Object.freeze({ contributions: 1 }),
    threshold: (s) => s.approvedContributions >= 1,
  }),
  Object.freeze({
    id: "contributor-5",
    category: "Contribution",
    title: "Lead Engineering Curator",
    criteria: "Author 5 approved Library contributions.",
    earned: "For five Library contributions that were reviewed and approved.",
    after: Object.freeze({ contributions: 5 }),
    threshold: (s) => s.approvedContributions >= 5,
  }),
  Object.freeze({
    id: "moderator-service",
    category: "Stewardship",
    title: "Community Steward & Moderator",
    criteria: "Hold moderator or administrator stewardship role.",
    earned: "For looking after the community as a moderator.",
    threshold: (s) => canModerate(s.role),
  }),
]);

// Pure 32-bit x 2 hash (portable across Node & browser) producing deterministic
// certificate verification codes without relying on node:crypto.
export function buildVerifyId(username, certId) {
  const input = `workstour:cert:${String(username ?? "").toLowerCase()}:${String(certId ?? "")}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i + 1) * 131;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const hex =
    h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  return `WT-CERT-${hex.slice(0, 10).toUpperCase()}`;
}

export function rankOf(points = 0) {
  const pts = Math.max(0, Math.round(Number(points) || 0));
  let current = RANKS[0];
  let next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (pts >= RANKS[i].min) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }
  if (!next) {
    return {
      ...current,
      nextRank: null,
      progressPct: 100,
      pointsToNext: 0,
    };
  }
  const span = Math.max(1, next.min - current.min);
  return {
    ...current,
    nextRank: next,
    progressPct: Math.min(100, Math.round(((pts - current.min) / span) * 100)),
    pointsToNext: Math.max(0, next.min - pts),
  };
}

export function completedCampusesOf(
  seenFloorIds = [],
  campuses = PUBLIC_CAMPUSES,
) {
  const seen = new Set(seenFloorIds.map(Number));
  const done = [];
  for (const campus of campuses) {
    if (!campus.floors?.length) continue;
    if (campus.floors.every((id) => seen.has(Number(id)))) {
      done.push({
        id: campus.id,
        slug: campus.slug,
        name: campus.name,
        floorCount: campus.floors.length,
        floorIds: campus.floors,
      });
    }
  }
  return done;
}

export function computeTargets(metrics = {}) {
  return TARGET_DEFS.map((def) => {
    const raw = Number(metrics[def.metric] ?? 0);
    const current = Math.min(def.goal, Math.max(0, raw));
    const pct = Math.round((current / def.goal) * 100);
    return {
      ...def,
      current,
      raw,
      pct,
      done: raw >= def.goal,
    };
  });
}

// The day a certificate was earned: when the floor or the contribution that
// completed it came in. `null` where the park kept no date for it.
const dayOf = (at) => {
  const ms = at ? Date.parse(at) : NaN;
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
};
const nth = (dates, n) =>
  dates.length < n ? null : (dates.toSorted()[n - 1] ?? null);

export function computeCertificates({
  username,
  displayName,
  role = "visitor",
  floorsSeen = 0,
  campusesCompleted = [],
  approvedContributions = 0,
  // When each floor was first visited ([id, date]), and each contribution.
  floorDates = [],
  contributionDates = [],
  // The industry it was earned in.
  sector = SECTOR_CLUSTER.slug,
}) {
  const safeUser = String(username ?? "").toLowerCase();
  const recipient = String(displayName || safeUser || "Visitor");
  const firstOn = new Map(
      floorDates.map(([id, at]) => [Number(id), dayOf(at)]),
    ),
    visits = [...firstOn.values()].filter(Boolean),
    contributions = contributionDates.map(dayOf).filter(Boolean);
  const state = { role, floorsSeen, approvedContributions };
  const certs = [];
  for (const def of CERTIFICATE_CATALOG) {
    if (!def.threshold(state)) continue;
    certs.push({
      id: def.id,
      verifyId: buildVerifyId(safeUser, def.id),
      title: def.title,
      category: def.category,
      criteria: def.criteria,
      earned: def.earned,
      username: safeUser,
      recipient,
      sector,
      issuedAt: def.after?.floors
        ? nth(visits, def.after.floors)
        : def.after
          ? nth(contributions, def.after.contributions)
          : null,
      issuer: "Works Tour Industrial Cluster Library",
    });
  }
  for (const campus of campusesCompleted) {
    const certId = `campus-${campus.slug}`,
      days = (campus.floorIds ?? [null]).map((id) => firstOn.get(Number(id)));
    certs.push({
      id: certId,
      verifyId: buildVerifyId(safeUser, certId),
      title: `${campus.name} completed`,
      category: "Campus",
      criteria: `Complete all ${campus.floorCount} floors of ${campus.name}.`,
      earned: `For visiting all ${campus.floorCount} floors of ${campus.name}.`,
      username: safeUser,
      recipient,
      sector,
      issuedAt: days.every(Boolean) ? days.toSorted().at(-1) : null,
      issuer: "Works Tour Industrial Cluster Library",
      campusSlug: campus.slug,
    });
  }
  return certs;
}

export function computeProfileStats({
  username = "",
  displayName = "",
  role = "visitor",
  seenFloorIds = [],
  approvedContributions = 0,
  pendingContributions = 0,
  communityPosts = 0,
  floorDates = [],
  contributionDates = [],
  campuses = PUBLIC_CAMPUSES,
}) {
  const uniqueFloors = [...new Set(seenFloorIds.map(Number).filter(Boolean))];
  const floorsSeen = uniqueFloors.length;
  const campusesCompleted = completedCampusesOf(uniqueFloors, campuses);
  const certificates = computeCertificates({
    username,
    displayName,
    role,
    floorsSeen,
    campusesCompleted,
    approvedContributions,
    floorDates,
    contributionDates,
  });
  const metrics = {
    floorsSeen,
    campusesCompleted: campusesCompleted.length,
    approvedContributions,
    pendingContributions,
    communityPosts,
  };
  const targets = computeTargets(metrics);
  const targetBonus = targets
    .filter((t) => t.done)
    .reduce((sum, t) => sum + t.rewardPts, 0);
  const breakdown = {
    floors: floorsSeen * POINTS.floorVisit,
    campuses: campusesCompleted.length * POINTS.campusComplete,
    contributions: approvedContributions * POINTS.approvedEdit,
    discussions: communityPosts * POINTS.communityPost,
    certificates: certificates.length * POINTS.certificate,
    targets: targetBonus,
  };
  const points = Object.values(breakdown).reduce((sum, n) => sum + n, 0);
  return {
    points,
    breakdown,
    rank: rankOf(points),
    metrics,
    targets,
    campusesCompleted,
    certificates,
  };
}

export function summarizeLeaderboard(entries = []) {
  return [...entries]
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.certificatesCount - a.certificatesCount ||
        b.approvedContributions - a.approvedContributions ||
        String(a.username).localeCompare(String(b.username)),
    )
    .map((entry, idx) => ({ ...entry, position: idx + 1 }));
}
