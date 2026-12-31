import {
  computeOverviewStats,
  fmt,
  formatMemory,
  formatUptime,
  relativeTime,
} from "./status-figures.js";
import {
  buildChecksCard,
  buildMilestonesCard,
  buildQueueCard,
  buildRequestsAndFeaturesCard,
  root,
  segmentedBar,
} from "./status-cards.js";
import { element } from "./status-detail.js";
import { buildNow } from "./status-now.js";
import { CAMPUS_SCOPE_NOTE } from "../core/campus-scope.js";

function overallState(snapshot, health, healthState, connectionState) {
  if (connectionState === "offline")
    return { tone: "bad", label: "Offline · showing last update" };
  if (connectionState === "error")
    return { tone: "bad", label: "Status feed unavailable" };
  if (connectionState === "stale")
    return { tone: "warn", label: "Reconnecting · showing last update" };
  if (!snapshot) return { tone: "neutral", label: "Loading live status…" };
  if (healthState === "ok" && health?.ok === false)
    return { tone: "bad", label: "App health degraded" };
  if (snapshot.sourceState === "incomplete")
    return { tone: "warn", label: "Records incomplete" };
  if (healthState === "error")
    return { tone: "warn", label: "Records live · health check unavailable" };
  return { tone: "good", label: "All systems operational" };
}

function releaseLabel() {
  const text =
    document.querySelector("[data-release-version]")?.textContent ?? "";
  return text.match(/v[\d.]+(?:-[\w.]+)?/)?.[0] ?? "v—";
}

function buildHero(state, snapshot, health, healthState) {
  const hero = element("header", "ov-hero");
  const lead = element("div", "ov-hero-lead");
  const dot = element("span", `ov-dot ov-dot-${state.tone}`);
  dot.setAttribute("aria-hidden", "true");
  const headline = element("h1", "ov-headline", state.label);
  lead.append(dot, headline);

  const meta = element("div", "ov-hero-meta");
  meta.append(element("span", "ov-chip", releaseLabel()));
  if (healthState === "ok" && health) {
    meta.append(
      element("span", "ov-chip", `Up ${formatUptime(health.uptimeSeconds)}`),
      element(
        "span",
        "ov-chip",
        `${health.sessions ?? 0} ${health.sessions === 1 ? "session" : "sessions"}`,
      ),
    );
  }
  if (snapshot?.revision) {
    const rev = element("span", "ov-chip ov-mono");
    rev.textContent = snapshot.revision.slice(0, 8);
    rev.title = `Source revision ${snapshot.revision}`;
    meta.append(rev);
  }
  if (snapshot?.latestSourceAt) {
    const updated = element(
      "span",
      "ov-chip",
      `Updated ${relativeTime(snapshot.latestSourceAt)}`,
    );
    updated.title = snapshot.latestSourceAt;
    meta.append(updated);
  }
  hero.append(lead, meta);
  return hero;
}

function kpiTile({
  label,
  value,
  sub,
  bar,
  focusKey,
  onClick,
  tone = "neutral",
}) {
  const tag = onClick ? "button" : "div";
  const tile = element(tag, `ov-kpi ov-kpi-${tone}`);
  if (onClick) {
    tile.type = "button";
    tile.dataset.ovFocus = focusKey;
    tile.addEventListener("click", onClick);
  }
  const top = element("div", "ov-kpi-top");
  top.append(element("span", "ov-kpi-label", label));
  if (onClick) {
    const arrow = element("span", "ov-kpi-arrow", "→");
    arrow.setAttribute("aria-hidden", "true");
    top.append(arrow);
  }
  tile.append(top, element("div", "ov-kpi-value", value));
  if (bar) tile.append(bar);
  tile.append(element("div", "ov-kpi-sub", sub));
  return tile;
}

function buildKpis(stats, health, healthState, onNavigate) {
  const grid = element("div", "ov-kpis");
  const { tasks, inventory } = stats;

  grid.append(
    kpiTile({
      label: "Project tasks",
      value: `${tasks.completed} / ${tasks.total}`,
      sub: `${tasks.pct}% done · ${tasks.running} running · ${tasks.plan} queued`,
      bar: segmentedBar(
        [
          { value: tasks.completed, tone: "completed" },
          { value: tasks.running, tone: "running" },
          { value: tasks.plan, tone: "plan" },
        ],
        `${tasks.completed} completed, ${tasks.running} running, ${tasks.plan} queued`,
      ),
      focusKey: "kpi-tasks",
      onClick: () => onNavigate("tasks"),
      tone: "completed",
    }),
    kpiTile({
      label: "Campuses · floors",
      value: `${fmt(inventory.campuses)} · ${fmt(inventory.floors)}`,
      sub: inventory.activeCampus
        ? `${fmt(inventory.buildings)} bldgs · Active: ${inventory.activeCampus.reference ?? ""} ${inventory.activeCampus.title}`.trim()
        : `${fmt(inventory.buildings)} buildings`,
      bar: segmentedBar(
        [
          { value: inventory.completedCampuses, tone: "completed" },
          { value: inventory.activeCampuses, tone: "accent" },
          {
            value: Math.max(
              0,
              inventory.campuses -
                inventory.completedCampuses -
                inventory.activeCampuses,
            ),
            tone: "muted",
          },
        ],
        `${inventory.completedCampuses} completed, ${inventory.activeCampuses} active of ${inventory.campuses} campuses`,
      ),
      focusKey: "kpi-campuses",
      onClick: () => onNavigate("campuses"),
      tone: "accent",
    }),
    kpiTile({
      label: "Object review",
      value: `${fmt(inventory.software)} / ${fmt(inventory.groups)}`,
      sub: `${fmt(inventory.accepted)} accepted · ${inventory.softwarePct}% software checked`,
      bar: segmentedBar(
        [
          { value: inventory.accepted, tone: "completed" },
          {
            value: Math.max(0, inventory.software - inventory.accepted),
            tone: "software",
          },
          {
            value: Math.max(0, inventory.groups - inventory.software),
            tone: "muted",
          },
        ],
        `${inventory.accepted} accepted, ${inventory.software} software checked of ${inventory.groups} object groups`,
      ),
      focusKey: "kpi-objects",
      onClick: () => onNavigate("campuses"),
      tone: "software",
    }),
  );

  if (healthState === "ok" && health) {
    const entries = Object.entries(health.features ?? {});
    const onCount = entries.filter(([, enabled]) => enabled).length;
    const res = health.resources ?? {};
    const usedMb =
      Number.isFinite(res.memoryMb) && Number.isFinite(res.freeMemoryMb)
        ? Math.max(0, res.memoryMb - res.freeMemoryMb)
        : (res.usedByParkMb ?? 0);
    const totalMb = res.memoryMb ?? 0;
    grid.append(
      kpiTile({
        label: "Runtime health",
        value: `${onCount} / ${entries.length} on`,
        sub: totalMb
          ? `${formatMemory(res.usedByParkMb)} app · ${formatMemory(res.freeMemoryMb)} free / ${formatMemory(totalMb)} · ${res.processors ?? "?"} CPU`
          : `App ${formatMemory(res.usedByParkMb)}`,
        bar: totalMb
          ? segmentedBar(
              [
                { value: res.usedByParkMb ?? 0, tone: "accent" },
                {
                  value: Math.max(0, usedMb - (res.usedByParkMb ?? 0)),
                  tone: "running",
                },
                { value: res.freeMemoryMb ?? 0, tone: "muted" },
              ],
              `${formatMemory(res.usedByParkMb)} used by park, ${formatMemory(res.freeMemoryMb)} free of ${formatMemory(totalMb)}`,
            )
          : null,
        tone: onCount === entries.length ? "good" : "warn",
      }),
    );
  } else {
    grid.append(
      kpiTile({
        label: "Runtime health",
        value: healthState === "loading" ? "Checking…" : "Unavailable",
        sub:
          healthState === "loading"
            ? "Querying /api/health"
            : "Health endpoint did not respond",
        tone: healthState === "loading" ? "neutral" : "warn",
      }),
    );
  }
  return grid;
}

let lastKey = "";

function buildBrowserCard() {
  const card = element("section", "ov-card");
  card.dataset.ovSection = "browser";
  const head = element("div", "ov-card-head");
  head.append(element("h2", "ov-card-title", "Browser & device status"));
  const copyBtn = element("button", "ov-link-btn", "Copy report");
  copyBtn.type = "button";
  head.append(copyBtn);

  let glInfo = "Unavailable";
  let webgl2 = "No";
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (gl) {
      webgl2 = c.getContext("webgl2") ? "Yes" : "WebGL1";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      glInfo = ext
        ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)).slice(0, 48)
        : "Available";
    }
  } catch {
    glInfo = "Blocked";
  }

  const rows = [
    ["Connection", navigator.onLine ? "Online" : "Offline"],
    [
      "Viewport",
      `${window.innerWidth}×${window.innerHeight} @${(window.devicePixelRatio || 1).toFixed(1)}x`,
    ],
    ["WebGL2 / GPU", `${webgl2} · ${glInfo}`],
    [
      "Hardware",
      `${navigator.hardwareConcurrency || "?"} threads · ${navigator.deviceMemory || "?"} GB RAM`,
    ],
    [
      "Pointer / Motion",
      `${matchMedia("(pointer: coarse)").matches ? "Touch" : "Mouse"} · ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "Reduced" : "Full"}`,
    ],
  ];
  const dl = element("dl", "status-detail-fields");
  for (const [k, v] of rows)
    dl.append(element("dt", "", k), element("dd", "", v));
  copyBtn.onclick = async () => {
    const txt = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
    try {
      await navigator.clipboard.writeText(txt);
      copyBtn.textContent = "Copied";
    } catch {
      copyBtn.textContent = "Unavailable";
    }
    setTimeout(() => (copyBtn.textContent = "Copy report"), 1600);
  };
  card.append(head, dl);
  return card;
}

export function renderOverview({
  snapshot,
  health,
  healthState,
  connectionState,
  onNavigate,
  onOpenCheck,
  onOpenRecords,
}) {
  const container = root();
  if (!container) return;
  const key = JSON.stringify([
    connectionState,
    healthState,
    snapshot?.revision,
    snapshot?.inventoryRevision,
    snapshot?.sourceState,
    snapshot?.live,
    // Times on the board are counted from now, so it is redrawn each minute.
    Math.floor(Date.now() / 60_000),
    snapshot?.checks?.[0]?.check,
    snapshot?.checks?.[0]?.result,
    health?.ok,
    health?.sessions,
    health?.uptimeSeconds != null
      ? Math.floor(health.uptimeSeconds / 60)
      : null,
    health?.resources?.usedByParkMb,
    health?.resources?.freeMemoryMb,
    health?.features,
  ]);
  if (key === lastKey && container.childElementCount > 0) return;
  lastKey = key;

  const focused = document.activeElement;
  const focusKey = container.contains(focused)
    ? focused.dataset.ovFocus
    : undefined;
  const state = overallState(snapshot, health, healthState, connectionState);
  const frag = document.createDocumentFragment();
  frag.append(buildHero(state, snapshot, health, healthState));

  if (!snapshot) {
    frag.append(
      element(
        "p",
        "empty-state",
        connectionState === "error" || connectionState === "offline"
          ? "Waiting for a connection to the status feed."
          : "Loading live app status…",
      ),
    );
    container.replaceChildren(frag);
    return;
  }

  const now = buildNow(snapshot, root);
  if (now) frag.append(now);
  const stats = computeOverviewStats(snapshot);
  frag.append(buildKpis(stats, health, healthState, onNavigate));
  frag.append(element("p", "ov-scope-note", CAMPUS_SCOPE_NOTE));

  const grid = element("div", "ov-grid");
  const left = element("div", "ov-col");
  const right = element("div", "ov-col");
  left.append(
    buildMilestonesCard(stats.milestones, onNavigate),
    buildQueueCard(snapshot, onOpenRecords),
  );
  right.append(
    buildChecksCard(snapshot, onOpenCheck, onOpenRecords),
    buildRequestsAndFeaturesCard(stats, health, healthState, onOpenRecords),
    buildBrowserCard(),
  );
  grid.append(left, right);
  frag.append(grid);

  container.replaceChildren(frag);
  if (focusKey) {
    container
      .querySelector(`[data-ov-focus="${focusKey}"]`)
      ?.focus({ preventScroll: true });
  }
}
