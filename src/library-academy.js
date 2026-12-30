import { el } from "./library-home.js";

function lessonCard(lesson) {
  const card = el("a", "lib-card lib-academy-card");
  card.href = `/library/lesson/${encodeURIComponent(lesson.id)}`;
  card.title = `${lesson.id} · ${lesson.title}`;
  const head = el("div", "lib-card-head");
  head.append(
    el("span", "lib-code-tag", lesson.code ?? lesson.id),
    el("span", "lib-status-tag", lesson.category),
  );
  card.append(head, el("h3", "", lesson.title));
  const facts = el("div", "lib-academy-facts");
  const stepCount = lesson.stepCount ?? lesson.steps?.length ?? 0;
  const floorCount = lesson.floorCount ?? lesson.linkedFloors?.length ?? 0;
  facts.append(
    el("span", "", `${stepCount} steps · ${floorCount} linked floors`),
    el(
      "span",
      "",
      `${lesson.references?.length ?? lesson.referenceCount ?? 0} sources`,
    ),
  );
  card.append(facts);
  return card;
}

export function renderAcademyCatalogue(lessons = []) {
  const wrap = el("section", "lib-academy", "");
  wrap.id = "academy";
  wrap.append(
    el("h2", "lib-section-title", `Lessons (${lessons.length})`),
    el(
      "p",
      "lib-summary-copy",
      "Short, sourced lessons linked to the registered route and objects.",
    ),
  );
  const groups = new Map();
  for (const lesson of lessons) {
    if (!groups.has(lesson.category)) groups.set(lesson.category, []);
    groups.get(lesson.category).push(lesson);
  }
  for (const [category, group] of groups) {
    const detail = el("details", "lib-academy-group");
    detail.open = true;
    detail.append(el("summary", "", `${category} · ${group.length}`));
    const grid = el("div", "lib-academy-grid");
    group.forEach((lesson) => grid.append(lessonCard(lesson)));
    detail.append(grid);
    wrap.append(detail);
  }
  return wrap;
}

export function renderProcessAcademy(item) {
  const wrap = el("div", "lib-academy-process");
  const lessons = item.academicLessons ?? [];
  wrap.append(
    el("h2", "lib-section-title", "Academic operation"),
    el(
      "p",
      "lib-summary-copy",
      lessons.length
        ? "These lessons are matched to named sections or machines on this route. The route record remains the source for the installed sequence."
        : "No named academic lesson is linked to this registered route yet. The route record remains available while the section is reviewed.",
    ),
  );
  lessons.forEach((lesson) => wrap.append(lessonCard(lesson)));
  return wrap;
}

export function renderProcessFormula(item) {
  const box = el("section", "lib-academy-formula");
  box.append(
    el("h2", "lib-section-title", "Formula and checks"),
    el(
      "p",
      "lib-summary-copy",
      "Use the named recipe, measured settings and release checks for this operation. No design value is treated as a factory measurement.",
    ),
  );
  const list = el("ul", "lib-mat-list");
  for (const check of item.content?.checks ?? [])
    list.append(el("li", "", check));
  box.append(list);
  return box;
}

export function renderProcessLinks(item) {
  const box = el("section", "lib-academy-links-page");
  box.append(el("h2", "lib-section-title", "Objects and route links"));
  const grid = el("div", "lib-proc-chips");
  for (const object of [
    ...(item.fromObjects ?? []),
    ...(item.toObjects ?? []),
  ]) {
    const a = el(
      "a",
      "lib-proc-chip",
      `${object.objectCode || object.category} · ${object.title}`,
    );
    a.href = `/library/object/${encodeURIComponent(object.id)}`;
    grid.append(a);
  }
  for (const process of [
    ...(item.upstream ?? []),
    ...(item.downstream ?? []),
  ]) {
    const a = el(
      "a",
      "lib-proc-chip",
      `${process.shortId ?? process.id} · ${process.title}`,
    );
    a.href = `/library/process/${encodeURIComponent(process.id)}`;
    grid.append(a);
  }
  box.append(grid);
  return box;
}

export function renderLessonPage(lesson, tab = "overview") {
  const box = el("section", "lib-academy-process");
  const card = el("article", "lib-card lib-academy-card");
  if (tab === "overview") {
    card.append(el("p", "lib-summary-copy", lesson.lesson));
    const facts = el("div", "lib-academy-facts");
    facts.append(
      el("span", "", `Input · ${lesson.inputs}`),
      el("span", "", `Output · ${lesson.outputs}`),
      el("span", "", `Checks · ${(lesson.checks ?? []).join(" · ")}`),
    );
    card.append(facts);
  } else if (tab === "content") {
    card.append(
      el("p", "lib-summary-copy", lesson.lesson),
      el(
        "div",
        "lib-lesson-context",
        `Input · ${lesson.inputs}  |  Output · ${lesson.outputs}`,
      ),
    );
    const columns = el("div", "lib-lesson-columns");
    const steps = el("section", "lib-lesson-column");
    steps.append(el("h3", "", "Steps"));
    const stepList = el("ol", "lib-mat-list");
    for (const step of lesson.steps ?? []) stepList.append(el("li", "", step));
    steps.append(stepList);
    const checks = el("section", "lib-lesson-column");
    checks.append(el("h3", "", "Checks"));
    const checkList = el("ul", "lib-mat-list");
    for (const check of lesson.checks ?? [])
      checkList.append(el("li", "", check));
    checks.append(checkList);
    const formulas = el("section", "lib-lesson-column");
    formulas.append(el("h3", "", "Formula references"));
    formulas.append(
      el(
        "p",
        "lib-summary-copy",
        "Use measured inputs and the stated units. Formula references support the lesson and do not certify an installed factory setting.",
      ),
    );
    const formulaList = el("ul", "lib-mat-list");
    for (const formula of lesson.formulas ?? []) {
      const item = el("li");
      item.append(
        el("b", "", `${formula.name} · `),
        el("code", "", formula.expression),
        el("small", "lib-proc-role", ` ${formula.units}`),
      );
      formulaList.append(item);
    }
    if (!(lesson.formulas ?? []).length)
      formulaList.append(
        el("li", "lib-empty-note", "No lesson-specific formula is registered."),
      );
    formulas.append(formulaList);
    const sources = el("section", "lib-lesson-column");
    sources.append(el("h3", "", "Sources"));
    const sourceList = el("ul", "lib-mat-list");
    for (const ref of lesson.references ?? []) {
      const link = el("a", "lib-ref-link", ref.title);
      link.href = ref.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      sourceList.append(el("li", "", link));
    }
    sources.append(sourceList);
    columns.append(steps, checks, formulas, sources);
    card.append(columns);
  } else if (tab === "sources") {
    const list = el("ul", "lib-mat-list");
    for (const ref of lesson.references ?? []) {
      const link = el("a", "lib-ref-link", ref.title);
      link.href = ref.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      list.append(el("li", "", link));
    }
    card.append(list);
  }
  box.append(card);
  if (tab === "overview" && lesson.linkedFloors?.length) {
    const links = el("div", "lib-academy-links");
    for (const floor of lesson.linkedFloors) {
      const link = el("a", "lib-card", `${floor.code} · ${floor.title}`);
      link.href = `/library/floor/${encodeURIComponent(floor.code)}`;
      links.append(link);
    }
    box.append(el("h3", "lib-section-title", "Registered floors"), links);
  }
  if (tab === "overview" && lesson.processes?.length) {
    const links = el("div", "lib-academy-links");
    for (const process of lesson.processes) {
      const link = el(
        "a",
        "lib-card",
        `${process.shortId ?? process.id} · ${process.title}`,
      );
      link.href = `/library/process/${encodeURIComponent(process.id)}`;
      links.append(link);
    }
    box.append(
      el("h3", "lib-section-title", "Registered process routes"),
      links,
    );
  }
  if (tab === "overview" && lesson.linkedObjects?.length) {
    const links = el("div", "lib-academy-links");
    for (const object of lesson.linkedObjects) {
      const link = el(
        "a",
        "lib-card",
        `${object.code || object.id} · ${object.title}`,
      );
      link.href = `/library/object/${encodeURIComponent(object.id)}`;
      links.append(link);
    }
    box.append(el("h3", "lib-section-title", "Registered objects"), links);
  }
  return box;
}
