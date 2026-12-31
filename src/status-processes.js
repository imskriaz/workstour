// Campus-style 3-column Process board for /status#processes:
// Flow Type → Campus → Process routes, opening the exact same #status-detail
// modal with Details ↗ linking directly to /library/process/:id.
import {
  boardColumn,
  columnScroll,
  element,
  selectionRow,
} from "./status-columns.js";
import { openStatusDetail } from "./status-detail.js";
import { completionIcon } from "./status-lanes.js";

const root = () => document.getElementById("process-board-root");
const byId = (id) => document.getElementById(id);
let cachedIndex;
let loading;
let lastQuery = "";
const selection = { type: undefined, campus: undefined };

const TYPE_CODE = {
  material: "MAT",
  design: "DES",
  sample: "SMP",
  service: "SRV",
  utility: "UTL",
  effluent: "EFF",
  recycling: "REC",
  register: "REG",
};

function draw() {
  const host = root();
  if (!host || !cachedIndex) return;
  const oldScroll = columnScroll(host);
  const q = lastQuery.trim().toLowerCase();
  const all = cachedIndex.processes ?? [];
  const filtered = q
    ? all.filter((p) =>
        `${p.shortId ?? p.id} ${p.title} ${p.type} ${p.fromCode} ${p.toCode} ${p.campusCode}`
          .toLowerCase()
          .includes(q),
      )
    : all;

  const byType = new Map();
  for (const p of filtered) {
    const k = p.type || "material";
    if (!byType.has(k)) byType.set(k, []);
    byType.get(k).push(p);
  }
  const types = [...byType.keys()].sort();
  if (!selection.type || !byType.has(selection.type)) selection.type = types[0];
  const typeProcs = selection.type ? (byType.get(selection.type) ?? []) : [];

  const byCampus = new Map();
  for (const p of typeProcs) {
    const key = p.campusCode || "GLOBAL";
    if (!byCampus.has(key))
      byCampus.set(key, {
        code: key,
        title: p.campusTitle || "Global Commons",
        list: [],
      });
    byCampus.get(key).list.push(p);
  }
  const campuses = [...byCampus.values()].sort((a, b) =>
    a.code.localeCompare(b.code),
  );
  if (!selection.campus || !byCampus.has(selection.campus))
    selection.campus = campuses[0]?.code;
  const procs = selection.campus
    ? (byCampus.get(selection.campus)?.list ?? [])
    : [];

  const typeRows = types.map((t) =>
    selectionRow({
      key: `ptype-${t}`,
      reference: TYPE_CODE[t] ?? t.slice(0, 3).toUpperCase(),
      title: `${t[0].toUpperCase()}${t.slice(1)} flows`,
      lane: "running",
      label: `${byType.get(t).length} routes`,
      data: "procType",
      value: t,
      selected: t === selection.type,
      onSelect: () => {
        if (selection.type === t) return;
        selection.type = t;
        selection.campus = undefined;
        draw();
      },
      detail: () => ({
        kind: "process-type",
        code: TYPE_CODE[t] ?? t.slice(0, 3).toUpperCase(),
        title: `${t[0].toUpperCase()}${t.slice(1)} flows`,
        href: "/library#processes",
        rows: [
          ["Flow type", t],
          ["Routes", byType.get(t).length],
        ],
      }),
    }),
  );

  const campusRows = campuses.map((c) =>
    selectionRow({
      key: `pcamp-${c.code}`,
      reference: c.code,
      title: c.title,
      lane: "software",
      label: `${c.list.length} routes`,
      data: "procCampus",
      value: c.code,
      selected: c.code === selection.campus,
      onSelect: () => {
        if (selection.campus === c.code) return;
        selection.campus = c.code;
        draw();
      },
      detail: () => ({
        kind: "campus",
        code: c.code,
        title: c.title,
        rows: [
          ["Campus", c.code],
          ["Flow type", selection.type],
          ["Routes", c.list.length],
        ],
      }),
    }),
  );

  const procCards = procs.map((p) => {
    const card = element("button", "task-card compact-card object-card");
    card.type = "button";
    card.setAttribute("aria-haspopup", "dialog");
    const marks = element("span", "card-marks");
    marks.append(
      completionIcon(
        p.academicIds?.length ? "completed" : "unverified",
        p.type,
      ),
    );
    card.append(
      marks,
      element("span", "card-id", p.shortId ?? p.id),
      element("span", "card-title", `${p.title} (${p.fromCode}→${p.toCode})`),
    );
    card.title = `${p.shortId ?? p.id} · ${p.title} (${p.fromCode} → ${p.toCode})`;
    card.onclick = () =>
      openStatusDetail({
        kind: "process",
        code: p.shortId ?? p.id,
        title: p.title,
        href: `/library/process/${encodeURIComponent(p.id)}`,
        badge: {
          label: p.type,
          lane: p.academicIds?.length ? "completed" : "software",
        },
        view: {
          object: { title: p.title, category: "process", section: p.type },
          status: p.type,
          lane: "software",
          models: [],
          specimen: {
            entityType: "process",
            code: p.shortId ?? p.id,
            title: p.title,
          },
        },
        rows: [
          ["Process", p.shortId ?? p.id],
          ["Type", p.type],
          ["From", `${p.fromCode} ${p.fromTitle || ""}`.trim()],
          ["To", `${p.toCode} ${p.toTitle || ""}`.trim()],
          ["Campus", `${p.campusCode} ${p.campusTitle || ""}`.trim()],
          ["Linked lessons", p.academicIds?.length ?? 0],
        ],
        returnTo: () => card,
      });
    return card;
  });

  const doneTypes = types.filter((t) =>
    byType.get(t).every((p) => p.academicIds?.length),
  ).length;
  const doneCampuses = campuses.filter((c) =>
    c.list.every((p) => p.academicIds?.length),
  ).length;
  const doneProcs = procs.filter((p) => p.academicIds?.length).length;
  const board = element("div", "kanban campus-board process-board");
  const tCol = boardColumn(
    "proc-types",
    "Flow Types",
    typeRows,
    `${doneTypes}/${types.length}`,
    "No matching flow types",
    `${doneTypes} fully lesson-linked of ${types.length}`,
  );
  const cCol = boardColumn(
    "proc-campuses",
    "Campuses",
    campusRows,
    `${doneCampuses}/${campuses.length}`,
    "No matching campuses",
    `${doneCampuses} fully lesson-linked of ${campuses.length}`,
  );
  const pCol = boardColumn(
    "proc-routes",
    "Process Routes",
    procCards,
    `${doneProcs}/${procs.length}`,
    "No matching process routes",
    `${doneProcs} linked to a lesson of ${procs.length}`,
  );
  board.append(tCol, cCol, pCol);
  host.replaceChildren(board);
  tCol.scrollTop = oldScroll.get("proc-types") ?? 0;
  cCol.scrollTop = oldScroll.get("proc-campuses") ?? 0;
  pCol.scrollTop = oldScroll.get("proc-routes") ?? 0;
  const result = byId("process-filter-result");
  if (result)
    result.textContent = `${filtered.length} processes across ${types.length} types`;
}

export async function loadProcessBoard(query = "") {
  lastQuery = query;
  const host = root();
  if (!host) return;
  if (!cachedIndex) {
    if (!loading) {
      loading = fetch("/api/library/index", { cache: "no-store" })
        .then((r) => {
          if (!r.ok) throw new Error("Library index unavailable.");
          return r.json();
        })
        .then((d) => {
          cachedIndex = d;
        })
        .finally(() => {
          loading = undefined;
        });
    }
    try {
      await loading;
    } catch (err) {
      host.replaceChildren(element("p", "empty-state", err.message));
      return;
    }
  }
  draw();
}
