// Campus-style 3-column Teaching board for /status#teaching:
// Curriculum (M00–M08) → Lessons (L1–L45) → Objects (Formulas, Processes,
// Floors & registered Objects) using the exact same rows, modals & 3D stage.
import {
  boardColumn,
  columnScroll,
  element,
  selectionRow,
} from "./status-columns.js";
import { openStatusDetail } from "./status-detail.js";
import { completionIcon } from "./status-lanes.js";
import { setFilterBadge } from "./status-filters.js";
import { curriculumModal, openLessonModal } from "./status-teaching-modals.js";

const root = () => document.getElementById("teaching-board-root");
const byId = (id) => document.getElementById(id);
let cachedIndex;
let loading;
let lastQuery = "";
const selection = { curriculum: undefined, lesson: undefined };
const lessonDetailCache = new Map();

async function fetchLessonDetail(id) {
  if (lessonDetailCache.has(id)) return lessonDetailCache.get(id);
  const res = await fetch(
    `/api/library/item/lesson/${encodeURIComponent(id)}`,
    {
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const json = await res.json();
  lessonDetailCache.set(id, json.item);
  return json.item;
}

function teachingObjectRow(entry, indexKey) {
  const card = element("button", "task-card compact-card object-card");
  card.type = "button";
  card.setAttribute("aria-haspopup", "dialog");
  card.dataset.teachingFocus = indexKey;
  const marks = element("span", "card-marks");
  marks.append(completionIcon(entry.lane, entry.kindLabel));
  card.append(
    marks,
    element("span", "card-id", entry.code),
    element("span", "card-title", entry.title),
  );
  card.title = `${entry.kindLabel} · ${entry.code} · ${entry.title}`;
  card.addEventListener("click", () => {
    openStatusDetail({
      kind: entry.kind,
      code: entry.code,
      title: entry.title,
      href: entry.href,
      badge: { label: entry.kindLabel, lane: entry.lane },
      view: entry.specimen
        ? {
            object: {
              title: entry.title,
              category: entry.kind,
              section: entry.kindLabel,
            },
            status: entry.kindLabel,
            lane: entry.lane,
            models: [],
            specimen: entry.specimen,
          }
        : undefined,
      rows: entry.rows,
      description: entry.description,
      returnTo: () =>
        [...(root()?.querySelectorAll("[data-teaching-focus]") ?? [])].find(
          (n) => n.dataset.teachingFocus === indexKey,
        ),
    });
  });
  return card;
}

function buildLinkedObjects(index, lesson, kindFilter, q) {
  const out = [];
  if (!lesson) return out;
  const formulas = index.formulas ?? index.curriculumMeta?.formulas ?? [];
  const fById = new Map(formulas.map((f) => [f.id, f]));
  for (const fid of lesson.formulaIds ?? []) {
    const f = fById.get(fid);
    if (!f) continue;
    out.push({
      kind: "formula",
      kindLabel: "Formula",
      lane: "software",
      code: f.code ?? "F",
      title: `${f.name} · ${f.expression}`,
      href: `/library/formula/${encodeURIComponent(f.id)}`,
      rows: [
        ["Code", f.code],
        ["Expression", f.expression],
        ["Units", f.units || "—"],
        ["Example", f.example || ""],
      ],
      description: `Canonical formula linked to lesson ${lesson.code ?? lesson.id}.`,
      specimen: { entityType: "formula", code: f.code, title: f.name },
    });
  }
  for (const p of (index.processes ?? []).filter((x) =>
    x.academicIds?.includes(lesson.id),
  )) {
    out.push({
      kind: "process",
      kindLabel: "Process",
      lane: "running",
      code: p.shortId ?? p.id,
      title: `${p.title} (${p.fromCode}→${p.toCode})`,
      href: `/library/process/${encodeURIComponent(p.id)}`,
      rows: [
        ["Process", p.shortId ?? p.id],
        ["Type", p.type],
        ["From", p.fromCode],
        ["To", p.toCode],
        ["Campus", p.campusCode ?? "GLOBAL"],
      ],
      description: `Registered ${p.type} route linked to lesson ${lesson.code ?? lesson.id}.`,
      specimen: {
        entityType: "process",
        code: p.shortId ?? p.id,
        title: p.title,
      },
    });
  }
  const detail = lessonDetailCache.get(lesson.id);
  for (const fl of detail?.linkedFloors ?? []) {
    out.push({
      kind: "floor",
      kindLabel: "Floor",
      lane: "completed",
      code: fl.code,
      title: fl.title,
      href: `/library/floor/${encodeURIComponent(fl.code)}`,
      rows: [
        ["Floor", fl.code],
        ["Title", fl.title],
        ["Campus", fl.clusterSlug],
      ],
      specimen: { entityType: "floor", code: fl.code, title: fl.title },
    });
  }
  for (const obj of (detail?.linkedObjects ?? []).slice(0, 60)) {
    out.push({
      kind: "object",
      kindLabel: "Object",
      lane: "unverified",
      code: obj.code || "OBJ",
      title: obj.title,
      href: `/library/object/${encodeURIComponent(obj.id)}`,
      rows: [
        ["Code", obj.code || "—"],
        ["ID", obj.id],
      ],
      specimen: {
        entityType: "object",
        code: obj.code || "OBJ",
        title: obj.title,
      },
    });
  }
  return out.filter(
    (item) =>
      (kindFilter === "all" || item.kind === kindFilter) &&
      (!q ||
        `${item.code} ${item.title} ${item.kindLabel}`
          .toLowerCase()
          .includes(q)),
  );
}

function draw() {
  const host = root();
  if (!host || !cachedIndex) return;
  const oldScroll = columnScroll(host);
  const q = lastQuery.trim().toLowerCase();
  const kindFilter = byId("teaching-object-type")?.value || "all";
  setFilterBadge("teaching-filter-toggle", Number(kindFilter !== "all"));

  const modules = cachedIndex.curriculum ?? [];
  const lessonById = new Map((cachedIndex.academy ?? []).map((l) => [l.id, l]));
  const hasLinks = (m) =>
    (m.lessonIds ?? []).some((id) => {
      const l = lessonById.get(id);
      return (
        l &&
        ((l.formulaIds?.length ?? 0) > 0 ||
          (l.floorCount ?? 0) > 0 ||
          (cachedIndex.processes ?? []).some((p) =>
            p.academicIds?.includes(l.id),
          ))
      );
    });
  const mod =
    modules.find((m) => m.id === selection.curriculum) ??
    modules.find(hasLinks) ??
    modules[0];
  if (mod) selection.curriculum = mod.id;
  const modLessons = (mod?.lessonIds ?? [])
    .map((id) => lessonById.get(id))
    .filter(Boolean)
    .filter(
      (l) =>
        !q ||
        `${l.code ?? l.id} ${l.title} ${l.category}`.toLowerCase().includes(q),
    );
  const lesson =
    modLessons.find((l) => l.id === selection.lesson) ?? modLessons[0];
  if (lesson) {
    selection.lesson = lesson.id;
    if (!lessonDetailCache.has(lesson.id)) {
      void fetchLessonDetail(lesson.id).then((d) => {
        if (d && selection.lesson === d.id) draw();
      });
    }
  }

  const curriculumRows = modules.map((m) =>
    selectionRow({
      key: `cur-${m.id}`,
      reference: m.code || `M${m.id}`,
      title: m.title,
      lane: "software",
      label: `${m.lessonIds?.length ?? 0} lessons`,
      data: "curriculumSelect",
      value: m.id,
      selected: m.id === selection.curriculum,
      onSelect: () => {
        if (selection.curriculum === m.id) return;
        selection.curriculum = m.id;
        selection.lesson = undefined;
        draw();
      },
      detail: () => curriculumModal(m),
    }),
  );

  const lessonRows = modLessons.map((l) => {
    const key = `les-${l.id}`;
    const row = element("div", "task-card campus-row");
    const prog = element("button", "campus-progress");
    prog.type = "button";
    prog.dataset.progress = "";
    prog.dataset.campusFocus = `${key}-progress`;
    prog.setAttribute("aria-haspopup", "dialog");
    prog.setAttribute("aria-label", `Details for ${l.code ?? l.id} ${l.title}`);
    prog.title = `Open details for ${l.code ?? l.id} ${l.title}`;
    prog.append(completionIcon("running", l.category));
    prog.onclick = (e) => {
      e.stopPropagation();
      selection.lesson = l.id;
      draw();
      openLessonModal(l, mod, `${key}-progress`, fetchLessonDetail);
    };
    const btn = element("button", "campus-select");
    btn.type = "button";
    btn.dataset.lessonSelect = l.id;
    btn.dataset.campusFocus = key;
    btn.setAttribute("aria-pressed", String(l.id === selection.lesson));
    btn.title = `Select ${l.title}`;
    const idBadge = element(
      "span",
      "card-id campus-id-trigger",
      l.code ?? l.id,
    );
    const nameBlock = element("span", "campus-card-name");
    nameBlock.append(element("span", "card-title", l.title));
    btn.append(idBadge, nameBlock);
    btn.onclick = (e) => {
      if (e.target.closest(".campus-id-trigger")) {
        selection.lesson = l.id;
        draw();
        openLessonModal(l, mod, key, fetchLessonDetail);
        return;
      }
      if (selection.lesson === l.id) return;
      selection.lesson = l.id;
      draw();
    };
    row.append(prog, btn);
    return row;
  });

  const linkedItems = buildLinkedObjects(cachedIndex, lesson, kindFilter, q);
  const objectCards = linkedItems.map((o, i) =>
    teachingObjectRow(o, `tobj-${i}-${o.code}`),
  );
  const doneModules = modules.filter(hasLinks).length;
  const doneLessons = modLessons.filter(
    (l) =>
      (l.formulaIds?.length ?? 0) > 0 ||
      (l.floorCount ?? 0) > 0 ||
      (cachedIndex.processes ?? []).some((p) => p.academicIds?.includes(l.id)),
  ).length;
  const doneItems = linkedItems.filter((o) => o.lane === "completed").length;

  const board = element("div", "kanban campus-board teaching-board");
  const cCol = boardColumn(
    "curriculum",
    "Curriculum",
    curriculumRows,
    `${doneModules}/${modules.length}`,
    "No curriculum modules",
    `${doneModules} linked modules of ${modules.length}`,
  );
  const lCol = boardColumn(
    "lessons",
    "Lessons",
    lessonRows,
    `${doneLessons}/${modLessons.length}`,
    q ? "No matching lessons" : "No linked lessons",
    `${doneLessons} linked lessons of ${modLessons.length}`,
  );
  const oCol = boardColumn(
    "teaching-objects",
    "Objects · Formulas · Processes",
    objectCards,
    `${doneItems}/${linkedItems.length}`,
    lesson ? "No matching linked items" : "Select a lesson",
    `${doneItems} completed of ${linkedItems.length}`,
  );
  board.append(cCol, lCol, oCol);
  host.replaceChildren(board);
  cCol.scrollTop = oldScroll.get("curriculum") ?? 0;
  lCol.scrollTop = oldScroll.get("lessons") ?? 0;
  oCol.scrollTop = oldScroll.get("teaching-objects") ?? 0;
  const result = byId("teaching-filter-result");
  if (result)
    result.textContent = `${modules.length} modules · ${modLessons.length} lessons · ${objectCards.length} linked items`;
}

export async function loadTeachingBoard(query = "") {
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

export function refreshTeachingBoard() {
  draw();
}
