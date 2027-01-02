// Compact Teaching renderers for /library:
// Lesson, Curriculum module, and Formula pages (zero duplicate summaries,
// single-row KPI strips, live formula calculator), plus collapsed Academy list.
import { el, kpiStrip } from "./library-home.js";
import { makeRefNode } from "./library-doc.js";
import { cleanMasterText } from "../core/teaching-map.js";
import { renderFormulaCalculator } from "./library-formula-calc.js";

const cleanSourceText = (value) =>
  cleanMasterText(value).replace(/\s*\|\s*/g, " · ");

function chipRow(items, hrefOf, codeOf, titleOf, codeKind = "") {
  const wrap = el("div", "lib-proc-chips");
  for (const x of items) {
    const a = el("a", "lib-proc-chip");
    a.href = hrefOf(x);
    a.title = `${codeOf(x)} · ${titleOf(x)}`;
    a.append(
      el("span", `lib-code-tag${codeKind ? ` is-${codeKind}` : ""}`, codeOf(x)),
      el("span", "lib-proc-chip-name", titleOf(x)),
    );
    wrap.append(a);
  }
  return wrap;
}

function fold(title, contentNodes, open = false) {
  const det = el("details", "lib-ov-fold");
  if (open) det.open = true;
  det.append(el("summary", "lib-ov-fold-head", title));
  const body = el("div", "lib-ov-fold-body");
  body.append(...contentNodes);
  det.append(body);
  return det;
}

export function renderAcademyCatalogue(lessons = [], withHeading = true) {
  const wrap = el("section", "lib-academy");
  if (withHeading) {
    wrap.id = "academy";
    wrap.append(el("h2", "lib-section-title", `Lessons (${lessons.length})`));
  }
  const groups = new Map();
  for (const l of lessons) {
    const key = l.curriculumId ? `Module ${l.curriculumId}` : l.category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(l);
  }
  for (const [label, group] of [...groups.entries()].sort()) {
    const det = el("details", "lib-ov-fold is-nested lib-academy-group");
    det.append(el("summary", "lib-ov-fold-head", `${label} (${group.length})`));
    const body = el("div", "lib-ov-fold-body");
    const grid = el("div", "lib-grid lib-academy-grid");
    for (const l of group) {
      const card = el("a", "lib-card lib-academy-card");
      card.href = `/library/lesson/${encodeURIComponent(l.id)}`;
      card.title = `${l.code ?? l.id} · ${l.title}`;
      const head = el("div", "lib-card-head");
      head.append(
        el("span", "lib-code-tag is-lesson", l.code ?? l.id),
        el("span", "lib-status-tag", l.category),
      );
      card.append(
        head,
        el("h3", "", l.title),
        el(
          "small",
          "",
          `${l.stepCount ?? 0} steps · ${l.floorCount ?? 0} floors · ${l.formulaIds?.length ?? 0} formulas`,
        ),
      );
      grid.append(card);
    }
    body.append(grid);
    det.append(body);
    wrap.append(det);
  }
  return wrap;
}

export function drawCurriculumOverview(item, infoCol) {
  infoCol.append(
    kpiStrip([
      [item.chapterCount ?? item.submodules?.length ?? 0, "Chapters"],
      [item.lessons?.length ?? 0, "Lessons"],
      [item.formulas?.length ?? 0, "Formulas"],
      [item.processes?.length ?? 0, "Processes"],
    ]),
  );
  if (item.assignment)
    infoCol.append(
      el("p", "lib-summary-copy", `Assignment: ${item.assignment}`),
    );
  const folds = el("div", "lib-ov-folds lib-fold-block");
  const openFolds = [];
  const closedFolds = [];
  const pushFold = (det) => (det.open ? openFolds : closedFolds).push(det);
  if (item.lessons?.length)
    pushFold(
      fold(
        `Lessons (${item.lessons.length})`,
        [
          chipRow(
            item.lessons,
            (l) => `/library/lesson/${encodeURIComponent(l.id)}`,
            (l) => l.code ?? l.id,
            (l) => l.title,
            "lesson",
          ),
        ],
        true,
      ),
    );
  if (item.formulas?.length)
    pushFold(
      fold(`Formulas (${item.formulas.length})`, [
        chipRow(
          item.formulas,
          (f) => `/library/formula/${encodeURIComponent(f.id)}`,
          (f) => f.code ?? f.id,
          (f) => `${f.name} · ${f.expression}`,
          "formula",
        ),
      ]),
    );
  if (item.submodules?.length) {
    const list = el("div", "lib-chapter-list");
    const lessonsById = new Map((item.lessons ?? []).map((l) => [l.id, l]));
    const processesById = new Map((item.processes ?? []).map((p) => [p.id, p]));
    for (const sub of item.submodules) {
      const cDet = el("details", "lib-ov-fold is-nested");
      cDet.id = `chapter-${sub.id}`;
      cDet.append(
        el("summary", "lib-ov-fold-head", `${sub.id} · ${sub.title}`),
      );
      const body = el("div", "lib-ov-fold-body");
      for (const [k, v] of [
        ["Lessons", sub.lessons],
        ["3D assets", sub.assets],
        ["Make · See · Remake", sub.task],
      ])
        if (v) body.append(el("p", "lib-mat-p", `${k}: ${cleanSourceText(v)}`));
      const linkedLessons = (sub.lessonIds ?? [])
        .map((id) => lessonsById.get(id))
        .filter(Boolean);
      if (linkedLessons.length) {
        body.append(el("p", "lib-mat-p", "Lesson records"));
        body.append(
          chipRow(
            linkedLessons,
            (lesson) => `/library/lesson/${encodeURIComponent(lesson.id)}`,
            (lesson) => lesson.code ?? lesson.id,
            (lesson) => lesson.title,
            "lesson",
          ),
        );
      }
      const linkedProcesses = (sub.processIds ?? [])
        .map((id) => processesById.get(id))
        .filter(Boolean);
      if (sub.processIds?.length) {
        body.append(
          el(
            "p",
            "lib-mat-p",
            `Process routes · ${sub.processIds.length}${linkedProcesses.length < sub.processIds.length ? " · showing registered links" : ""}`,
          ),
        );
        if (linkedProcesses.length)
          body.append(
            chipRow(
              linkedProcesses.slice(0, 8),
              (process) => `/library/process/${encodeURIComponent(process.id)}`,
              (process) => process.shortId ?? process.id,
              (process) => process.title,
              "process",
            ),
          );
      }
      cDet.append(body);
      list.append(cDet);
    }
    pushFold(fold(`Source chapters (${item.submodules.length})`, [list]));
  }
  if (item.processes?.length)
    pushFold(
      fold(`Linked processes (${item.processes.length})`, [
        chipRow(
          item.processes,
          (p) => `/library/process/${encodeURIComponent(p.id)}`,
          (p) => p.shortId ?? p.id,
          (p) => `${p.title} (${p.fromCode}→${p.toCode})`,
          "process",
        ),
      ]),
    );
  folds.append(...openFolds, ...closedFolds);
  infoCol.append(folds);
}

export function drawLessonOverview(lesson, infoCol) {
  infoCol.append(
    kpiStrip([
      [lesson.steps?.length ?? 0, "Steps"],
      [lesson.formulas?.length ?? 0, "Formulas"],
      [lesson.linkedFloors?.length ?? 0, "Floors"],
      [lesson.processes?.length ?? 0, "Processes"],
    ]),
    el("p", "lib-summary-copy", lesson.lesson),
    el(
      "div",
      "lib-lesson-context",
      `In: ${lesson.inputs}  →  Out: ${lesson.outputs}`,
    ),
  );
  const folds = el("div", "lib-ov-folds lib-fold-block");
  const openFolds = [];
  const closedFolds = [];
  const pushFold = (det) => (det.open ? openFolds : closedFolds).push(det);
  const stepList = el("ol", "lib-mat-list");
  for (const s of lesson.steps ?? []) stepList.append(el("li", "", s));
  pushFold(fold(`Steps (${lesson.steps?.length ?? 0})`, [stepList], true));
  const checkList = el("ul", "lib-mat-list");
  for (const c of lesson.checks ?? []) checkList.append(el("li", "", c));
  pushFold(fold(`Checks (${lesson.checks?.length ?? 0})`, [checkList]));
  if (lesson.formulas?.length) {
    const fList = el("div", "lib-proc-chips");
    for (const f of lesson.formulas) {
      const a = f.id ? el("a", "lib-proc-chip") : el("span", "lib-proc-chip");
      if (f.id) a.href = `/library/formula/${encodeURIComponent(f.id)}`;
      a.append(
        el("span", "lib-code-tag is-formula", f.code || "F"),
        el("span", "lib-proc-chip-name", `${f.name}: ${f.expression}`),
      );
      fList.append(a);
    }
    pushFold(fold(`Formulas (${lesson.formulas.length})`, [fList], true));
  }
  if (lesson.references?.length) {
    const rList = el("ul", "lib-ref-list");
    for (const ref of lesson.references) {
      const node = makeRefNode(
        ref?.url || "",
        typeof ref === "string" ? ref : ref?.title || ref?.url || "",
        ref?.note || "",
      );
      if (!node) continue;
      const li = el("li");
      li.append(node);
      rList.append(li);
    }
    pushFold(fold(`Sources (${lesson.references.length})`, [rList]));
  }
  if (lesson.linkedFloors?.length)
    pushFold(
      fold(`Linked floors (${lesson.linkedFloors.length})`, [
        chipRow(
          lesson.linkedFloors,
          (f) => `/library/floor/${encodeURIComponent(f.code)}`,
          (f) => f.code,
          (f) => f.title,
          "floor",
        ),
      ]),
    );
  if (lesson.processes?.length)
    pushFold(
      fold(`Process routes (${lesson.processes.length})`, [
        chipRow(
          lesson.processes,
          (p) => `/library/process/${encodeURIComponent(p.id)}`,
          (p) => p.shortId ?? p.id,
          (p) => p.title,
          "process",
        ),
      ]),
    );
  if (lesson.linkedObjects?.length)
    pushFold(
      fold(`Linked objects (${lesson.linkedObjects.length})`, [
        chipRow(
          lesson.linkedObjects,
          (o) => `/library/object/${encodeURIComponent(o.id)}`,
          (o) => o.code || "OBJ",
          (o) => o.title,
        ),
      ]),
    );
  folds.append(...openFolds, ...closedFolds);
  infoCol.append(folds);
}

export function drawFormulaOverview(formula, infoCol) {
  const box = el("section", "lib-formula-hero");
  const top = el("div", "lib-formula-top");
  top.append(
    el("code", "lib-formula-big", formula.expression),
    el("span", "lib-status-tag", `Units: ${formula.units || "—"}`),
  );
  box.append(top);
  if (formula.example)
    box.append(
      el("p", "lib-summary-copy lib-muted", `Example: ${formula.example}`),
    );
  if (
    formula.sourceUrl &&
    !/textileschool\.com/i.test(formula.sourceUrl) &&
    !/textileschool/i.test(formula.source || "")
  ) {
    const source = el(
      "a",
      "lib-source-link",
      `Source · ${formula.source || "reference"}`,
    );
    source.href = formula.sourceUrl;
    if (/^https:\/\//i.test(formula.sourceUrl)) {
      source.target = "_blank";
      source.rel = "noopener noreferrer";
    }
    box.append(source);
  }
  const calc = renderFormulaCalculator(formula.id);
  if (calc) box.append(calc);
  infoCol.append(box);
  const folds = el("div", "lib-ov-folds lib-fold-block");
  if (formula.modules?.length)
    folds.append(
      fold(
        `Curriculum modules (${formula.modules.length})`,
        [
          chipRow(
            formula.modules,
            (m) => `/library/curriculum/${encodeURIComponent(m.id)}`,
            (m) => m.code,
            (m) => m.title,
            "curriculum",
          ),
        ],
        true,
      ),
    );
  if (formula.lessons?.length)
    folds.append(
      fold(
        `Linked lessons (${formula.lessons.length})`,
        [
          chipRow(
            formula.lessons,
            (l) => `/library/lesson/${encodeURIComponent(l.id)}`,
            (l) => l.code,
            (l) => l.title,
            "lesson",
          ),
        ],
        true,
      ),
    );
  if (formula.processes?.length)
    folds.append(
      fold(`Linked processes (${formula.processes.length})`, [
        chipRow(
          formula.processes,
          (p) => `/library/process/${encodeURIComponent(p.id)}`,
          (p) => p.shortId ?? p.id,
          (p) => p.title,
          "process",
        ),
      ]),
    );
  infoCol.append(folds);
}
