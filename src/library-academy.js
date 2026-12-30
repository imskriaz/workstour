// Compact 2-column Teaching renderers for /library:
// Lesson, Curriculum module, and Formula pages (matching Object/Campus chrome),
// plus collapsed Academy catalogue on /library home.
import { el } from "./library-home.js";
import { cleanMasterText } from "../core/teaching-map.js";

function extAnchor(ref) {
  const a = el("a", "lib-ref-link", ref.title || ref.url);
  a.href = ref.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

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

export function renderAcademyCatalogue(lessons = []) {
  const wrap = el("section", "lib-academy");
  wrap.id = "academy";
  wrap.append(el("h2", "lib-section-title", `Lessons (${lessons.length})`));
  const groups = new Map();
  for (const l of lessons) {
    const key = l.curriculumId ? `Module ${l.curriculumId}` : l.category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(l);
  }
  for (const [label, group] of [...groups.entries()].sort()) {
    const det = el("details", "lib-ov-fold lib-academy-group");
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

export function drawCurriculumOverview(item, sideSummary, infoCol, viewCol) {
  const stats = el("div", "lib-stats-row");
  for (const [v, l] of [
    [item.chapterCount ?? item.submodules?.length ?? 0, "Chapters"],
    [item.lessons?.length ?? 0, "Lessons"],
    [item.formulas?.length ?? 0, "Formulas"],
    [item.processes?.length ?? 0, "Processes"],
  ]) {
    const s = el("div", "lib-stat");
    s.append(el("b", "", String(v)), el("span", "", l));
    stats.append(s);
  }
  infoCol.append(stats);
  if (item.assignment)
    infoCol.append(
      el("p", "lib-summary-copy", `Assignment: ${item.assignment}`),
    );
  const folds = el("div", "lib-ov-folds");
  if (item.lessons?.length)
    folds.append(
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
    folds.append(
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
    for (const sub of item.submodules) {
      const cDet = el("details", "lib-ov-fold is-nested");
      cDet.append(
        el("summary", "lib-ov-fold-head", `${sub.id} · ${sub.title}`),
      );
      const body = el("div", "lib-ov-fold-body");
      for (const [k, v] of [
        ["Lessons", sub.lessons],
        ["3D assets", sub.assets],
        ["Make · See · Remake", sub.task],
      ])
        if (v) body.append(el("p", "lib-mat-p", `${k}: ${cleanMasterText(v)}`));
      cDet.append(body);
      list.append(cDet);
    }
    folds.append(fold(`Source chapters (${item.submodules.length})`, [list]));
  }
  if (item.processes?.length)
    folds.append(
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
  infoCol.append(folds);
  viewCol.append(
    sideSummary(
      "Module summary",
      [
        ["Code", item.code || `M${item.id}`],
        ["Track", item.roleTrack],
        ["Chapters", item.chapterCount ?? 0],
        ["Lessons", item.lessons?.length ?? 0],
        ["Formulas", item.formulas?.length ?? 0],
        ["Processes", item.processes?.length ?? 0],
      ],
      { label: "All modules", href: "/library#curriculum" },
    ),
  );
}

export function drawLessonOverview(lesson, sideSummary, infoCol, viewCol) {
  const stats = el("div", "lib-stats-row");
  for (const [v, l] of [
    [lesson.steps?.length ?? 0, "Steps"],
    [lesson.formulas?.length ?? 0, "Formulas"],
    [lesson.linkedFloors?.length ?? 0, "Floors"],
    [lesson.processes?.length ?? 0, "Processes"],
  ]) {
    const s = el("div", "lib-stat");
    s.append(el("b", "", String(v)), el("span", "", l));
    stats.append(s);
  }
  infoCol.append(
    stats,
    el("p", "lib-summary-copy", lesson.lesson),
    el(
      "div",
      "lib-lesson-context",
      `In: ${lesson.inputs}  →  Out: ${lesson.outputs}`,
    ),
  );
  const folds = el("div", "lib-ov-folds");
  const stepList = el("ol", "lib-mat-list");
  for (const s of lesson.steps ?? []) stepList.append(el("li", "", s));
  folds.append(fold(`Steps (${lesson.steps?.length ?? 0})`, [stepList], true));
  const checkList = el("ul", "lib-mat-list");
  for (const c of lesson.checks ?? []) checkList.append(el("li", "", c));
  folds.append(fold(`Checks (${lesson.checks?.length ?? 0})`, [checkList]));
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
    folds.append(fold(`Formulas (${lesson.formulas.length})`, [fList], true));
  }
  if (lesson.references?.length) {
    const rList = el("ul", "lib-ref-list");
    for (const ref of lesson.references) {
      const li = el("li");
      li.append(
        ref?.url ? extAnchor(ref) : document.createTextNode(String(ref)),
      );
      rList.append(li);
    }
    folds.append(fold(`Sources (${lesson.references.length})`, [rList]));
  }
  if (lesson.linkedFloors?.length)
    folds.append(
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
    folds.append(
      fold(`Process routes (${lesson.processes.length})`, [
        chipRow(
          lesson.processes.slice(0, 24),
          (p) => `/library/process/${encodeURIComponent(p.id)}`,
          (p) => p.shortId ?? p.id,
          (p) => p.title,
          "process",
        ),
      ]),
    );
  if (lesson.linkedObjects?.length)
    folds.append(
      fold(`Linked objects (${lesson.linkedObjects.length})`, [
        chipRow(
          lesson.linkedObjects.slice(0, 24),
          (o) => `/library/object/${encodeURIComponent(o.id)}`,
          (o) => o.code || "OBJ",
          (o) => o.title,
        ),
      ]),
    );
  infoCol.append(folds);
  viewCol.append(
    sideSummary(
      "Lesson summary",
      [
        ["Code", lesson.code ?? lesson.id],
        [
          "Module",
          lesson.curriculum
            ? `${lesson.curriculum.code} · ${lesson.curriculum.title}`
            : "—",
        ],
        ["Category", lesson.category],
        ["Steps", lesson.steps?.length ?? 0],
        ["Formulas", lesson.formulas?.length ?? 0],
        ["Floors", lesson.linkedFloors?.length ?? 0],
        ["Processes", lesson.processes?.length ?? 0],
      ],
      lesson.curriculum
        ? {
            label: `↑ ${lesson.curriculum.code}`,
            href: `/library/curriculum/${encodeURIComponent(lesson.curriculum.id)}`,
          }
        : { label: "All lessons", href: "/library#academy" },
    ),
  );
}

export function drawFormulaOverview(formula, sideSummary, infoCol, viewCol) {
  const box = el("section", "lib-formula-hero");
  box.append(
    el("code", "lib-formula-big", formula.expression),
    el("span", "lib-status-tag", `Units: ${formula.units || "—"}`),
  );
  if (formula.example)
    box.append(el("p", "lib-summary-copy", `Example: ${formula.example}`));
  infoCol.append(box);
  const folds = el("div", "lib-ov-folds");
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
  viewCol.append(
    sideSummary(
      "Formula record",
      [
        ["Code", formula.code],
        ["Units", formula.units || "—"],
        ["Modules", formula.modules?.length ?? 0],
        ["Lessons", formula.lessons?.length ?? 0],
        ["Processes", formula.processes?.length ?? 0],
      ],
      { label: "All formulas", href: "/library#formulas" },
    ),
  );
}
