// The status tab's figures: what it works out from the records and how it
// writes them. Nothing here touches the page.
import { laneByStatus } from "./status-lanes.js";

export const fmt = (value) => Number(value ?? 0).toLocaleString("en-US");

export function formatUptime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const total = Math.floor(seconds);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  if (days > 0) return `${days}d ${hours}h${minutes ? ` ${minutes}m` : ""}`;
  if (hours > 0) return `${hours}h${minutes ? ` ${minutes}m` : ""}`;
  if (minutes > 0) return `${minutes}m`;
  return `${total}s`;
}

export function formatMemory(mb) {
  if (!Number.isFinite(mb) || mb < 0) return "—";
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${Math.round(mb)} MB`;
}

function pct(part, total) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function plain(value) {
  return String(value ?? "")
    .replace(/!?\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
    .replace(/(\*\*|__|~~)(.+?)\1/g, "$2")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\x60([^\x60]+)\x60/g, "$1");
}

export function relativeTime(iso) {
  const time = Date.parse(iso ?? "");
  if (!Number.isFinite(time)) return "—";
  const delta = Math.max(0, Math.round((Date.now() - time) / 1000));
  if (delta < 60) return "just now";
  if (delta < 3600) return `${Math.floor(delta / 60)}m ago`;
  if (delta < 86_400) return `${Math.floor(delta / 3600)}h ago`;
  return `${Math.floor(delta / 86_400)}d ago`;
}

export function computeOverviewStats(snapshot) {
  const taskCounts = { plan: 0, running: 0, completed: 0 };
  const taskMap = new Map();
  const milestones = (snapshot.milestones ?? []).map((milestone) => {
    const counts = { plan: 0, running: 0, completed: 0 };
    for (const task of milestone.tasks ?? []) {
      taskMap.set(task.id, task);
      const lane = laneByStatus.get(task.status);
      if (!lane) continue;
      counts[lane]++;
      taskCounts[lane]++;
    }
    const total = counts.plan + counts.running + counts.completed;
    return {
      id: milestone.id,
      title: plain(milestone.title),
      status: milestone.status,
      // A milestone with a task still open is not completed, whatever its own
      // record says.
      lane:
        laneByStatus.get(milestone.status) === "completed" &&
        counts.completed < total
          ? "running"
          : (laneByStatus.get(milestone.status) ?? "plan"),
      gate: plain(milestone.gate),
      description: plain(milestone.description),
      total,
      ...counts,
      pct: pct(counts.completed, total),
    };
  });
  const totalTasks =
    taskCounts.plan + taskCounts.running + taskCounts.completed;
  const requestCounts = {};
  for (const { kind, status } of snapshot.tasks) {
    if (kind === "request" || kind === "archive")
      requestCounts[status] = (requestCounts[status] ?? 0) + 1;
  }
  const currentRequests = snapshot.summary?.current ?? 0;
  const archivedRequests = snapshot.summary?.archived ?? 0;

  const campuses = snapshot.inventory?.campuses ?? [];
  let buildings = 0;
  let floors = 0;
  const commons = (snapshot.inventory?.commons ?? []).flatMap(
    (section) => section.objects ?? [],
  );
  let groups = commons.length;
  let software = commons.filter(
    (item) =>
      item.review &&
      item.review.state !== "reset" &&
      item.review.level !== "reference",
  ).length;
  let accepted = commons.filter((item) => item.acceptance).length;
  let activeCampuses = 0;
  let completedCampuses = 0;
  let activeCampus = null;
  for (const campus of campuses) {
    buildings += campus.buildings ?? 0;
    floors += campus.floors?.length ?? 0;
    const routes = [
      `campus-${campus.slug}-route`,
      ...(campus.floors ?? []).map((floor) => floor.routeTask),
    ];
    const states = routes.map(
      (id) => laneByStatus.get(taskMap.get(id)?.status) ?? "plan",
    );
    if (states.includes("running")) {
      activeCampuses++;
      if (!activeCampus) {
        const firstRoute = taskMap.get(`campus-${campus.slug}-route`);
        activeCampus = {
          code: campus.code,
          title: campus.title,
          reference: firstRoute?.reference ?? null,
        };
      }
    } else if (states.length && states.every((lane) => lane === "completed")) {
      completedCampuses++;
    }
    for (const floor of campus.floors ?? []) {
      for (const item of floor.objects ?? []) {
        groups++;
        if (
          item.review &&
          item.review.state !== "reset" &&
          item.review.level !== "reference"
        )
          software++;
        if (item.acceptance) accepted++;
      }
    }
  }

  return {
    tasks: {
      total: totalTasks,
      ...taskCounts,
      pct: pct(taskCounts.completed, totalTasks),
    },
    inventory: {
      campuses: campuses.length,
      activeCampuses,
      completedCampuses,
      buildings,
      floors,
      groups,
      software,
      accepted,
      softwarePct: pct(software, groups),
      acceptedPct: pct(accepted, groups),
      activeCampus,
    },
    milestones,
    requests: {
      current: currentRequests,
      archived: archivedRequests,
      total: currentRequests + archivedRequests,
      byStatus: requestCounts,
    },
  };
}
