// The status tab's lists: milestones, the queue, recent checks, requests and
// feature switches, with the pieces they share with the tiles above them.
import { features as featureRegistry } from "../core/features.js";
import { lanes } from "./status-lanes.js";
import { element, openStatusDetail } from "./status-detail.js";

export const byId = (id) => document.getElementById(id);
export const root = () => byId("overview-root");

const FEATURE_TITLES = new Map(
  featureRegistry.all().map((feature) => [feature.id, feature.title]),
);

function shortFeatureName(id) {
  const full = FEATURE_TITLES.get(id);
  if (!full)
    return id.replace(/-/g, " ").replace(/^./, (ch) => ch.toUpperCase());
  const head = full.split(":")[0].trim();
  const label = head.length <= 28 ? head : id.replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function segmentedBar(segments, label) {
  const bar = element("div", "ov-bar");
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", label);
  const total = segments.reduce((sum, seg) => sum + seg.value, 0);
  if (total <= 0) return bar;
  for (const seg of segments) {
    if (seg.value <= 0) continue;
    const part = element("span", `ov-bar-seg ov-seg-${seg.tone}`);
    part.style.flexGrow = String(seg.value);
    bar.append(part);
  }
  return bar;
}

function pill(text, tone = "neutral") {
  return element("span", `ov-pill ov-pill-${tone}`, text);
}

function cardHeader(title, count, actionLabel, focusKey, onAction) {
  const head = element("div", "ov-card-head");
  const titleWrap = element("div", "ov-card-title");
  titleWrap.append(element("h2", "", title));
  if (count !== undefined && count !== null)
    titleWrap.append(element("span", "ov-count", String(count)));
  head.append(titleWrap);
  if (actionLabel && onAction) {
    const btn = element("button", "ov-link-btn", actionLabel);
    btn.type = "button";
    btn.dataset.ovFocus = focusKey;
    btn.addEventListener("click", onAction);
    head.append(btn);
  }
  return head;
}

export function buildMilestonesCard(milestones, onNavigate) {
  const card = element("section", "ov-card");
  card.append(
    cardHeader("Milestones", milestones.length, "View tasks", "ms-all", () =>
      onNavigate("tasks"),
    ),
  );
  const list = element("div", "ov-list");
  for (const ms of milestones) {
    const row = element("button", "ov-ms-row");
    row.type = "button";
    row.dataset.ovFocus = `ms-${ms.id}`;
    row.setAttribute("aria-haspopup", "dialog");
    row.append(
      element("span", "ov-ms-title", ms.title),
      segmentedBar(
        [
          { value: ms.completed, tone: "completed" },
          { value: ms.running, tone: "running" },
          { value: ms.plan, tone: "plan" },
        ],
        `${ms.completed} completed, ${ms.running} running, ${ms.plan} queued`,
      ),
      element("span", "ov-ms-num", `${ms.completed}/${ms.total}`),
      pill(lanes.get(ms.lane) ?? ms.status, ms.lane),
    );
    row.addEventListener("click", () => {
      openStatusDetail({
        kind: "milestone",
        title: ms.title,
        rows: [
          ["Status", lanes.get(ms.lane) ?? ms.status],
          ["Progress", `${ms.completed} of ${ms.total} completed (${ms.pct}%)`],
          ["Running", ms.running],
          ["Queued", ms.plan],
          ["Gate", ms.gate],
        ],
        description: ms.description,
        action: {
          label: "Open project tasks",
          run: () => onNavigate("tasks"),
        },
        returnTo: () =>
          root().querySelector(`[data-ov-focus="ms-${ms.id}"]`) ??
          byId("tab-overview"),
      });
    });
    list.append(row);
  }
  card.append(list);
  return card;
}

export function buildQueueCard(snapshot, onOpenRecords) {
  const queue = snapshot.handover?.queue ?? [];
  const card = element("section", "ov-card");
  card.append(
    cardHeader(
      "Next queue",
      queue.length,
      queue.length > 5 ? `All ${queue.length}` : "Open",
      "queue-all",
      () =>
        onOpenRecords(
          "Queue",
          () =>
            root().querySelector('[data-ov-focus="queue-all"]') ??
            byId("tab-overview"),
        ),
    ),
  );
  if (!queue.length) {
    card.append(element("p", "ov-empty", "No queued priorities."));
    return card;
  }
  const list = element("ol", "ov-queue");
  for (const [index, title] of queue.slice(0, 5).entries()) {
    const item = element("li", "ov-queue-item");
    item.append(
      element("span", "ov-queue-num", String(index + 1)),
      element("span", "ov-queue-text", title),
    );
    list.append(item);
  }
  card.append(list);
  return card;
}

export function buildChecksCard(snapshot, onOpenCheck, onOpenRecords) {
  const checks = snapshot.checks ?? [];
  const card = element("section", "ov-card");
  card.append(
    cardHeader("Recent checks", checks.length, "Search all", "checks-all", () =>
      onOpenRecords(
        "Results",
        () =>
          root().querySelector('[data-ov-focus="checks-all"]') ??
          byId("tab-overview"),
      ),
    ),
  );
  if (!checks.length) {
    card.append(element("p", "ov-empty", "No checks recorded yet."));
    return card;
  }
  const list = element("div", "ov-list");
  for (const [index, entry] of checks.slice(0, 6).entries()) {
    const row = element("button", "ov-check-row");
    row.type = "button";
    const key = `check-${index}`;
    row.dataset.ovFocus = key;
    row.setAttribute("aria-haspopup", "dialog");
    const head = element("div", "ov-check-head");
    head.append(
      element("strong", "ov-check-title", entry.check),
      element("span", "ov-check-date", entry.date ?? ""),
    );
    row.append(head, element("span", "ov-check-result", entry.result));
    row.addEventListener("click", () =>
      onOpenCheck(
        entry,
        () =>
          root().querySelector(`[data-ov-focus="${key}"]`) ??
          byId("tab-overview"),
      ),
    );
    list.append(row);
  }
  card.append(list);
  return card;
}

export function buildRequestsAndFeaturesCard(
  stats,
  health,
  healthState,
  onOpenRecords,
) {
  const card = element("section", "ov-card");
  const { requests } = stats;
  card.append(
    cardHeader(
      "Requests & features",
      requests.total,
      "Audits",
      "audits-all",
      () =>
        onOpenRecords(
          "Audits",
          () =>
            root().querySelector('[data-ov-focus="audits-all"]') ??
            byId("tab-overview"),
        ),
    ),
  );
  const by = requests.byStatus ?? {};
  const summary = element("div", "ov-req-strip");
  for (const [label, value, tone] of [
    ["Built", by.built ?? 0, "completed"],
    ["Partly", by.partly ?? 0, "running"],
    ["Active", by["in-progress"] ?? 0, "running"],
    ["Queued", by.queued ?? 0, "plan"],
    ["Current", requests.current, "neutral"],
    ["Archive", requests.archived, "neutral"],
  ]) {
    const stat = element("div", "ov-req-stat");
    stat.append(
      element("span", `ov-req-val ov-tone-${tone}`, String(value)),
      element("span", "ov-req-lbl", label),
    );
    summary.append(stat);
  }
  card.append(summary);

  if (healthState === "ok" && health?.features) {
    const grid = element("div", "ov-features");
    for (const [id, enabled] of Object.entries(health.features)) {
      const chip = element("span", `ov-feat ${enabled ? "is-on" : "is-off"}`);
      const dot = element("span", "ov-feat-dot");
      dot.setAttribute("aria-hidden", "true");
      chip.append(dot, element("span", "", shortFeatureName(id)));
      chip.title = `${FEATURE_TITLES.get(id) ?? id}: ${enabled ? "On" : "Off"}`;
      grid.append(chip);
    }
    card.append(grid);
  } else if (healthState === "error") {
    card.append(
      element(
        "p",
        "ov-empty",
        "Feature switches unavailable (could not reach /api/health).",
      ),
    );
  }
  return card;
}

export function buildBrowserCard() {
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
