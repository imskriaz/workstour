import { el } from "./library-home.js";

function lessonCard(lesson) {
  const card = el("article", "lib-card lib-academy-card");
  card.append(
    el("small", "lib-code-tag", lesson.category),
    el("h3", "", lesson.title),
  );
  const facts = el("div", "lib-academy-facts");
  facts.append(
    el("span", "", `Input · ${lesson.inputs}`),
    el("span", "", `Output · ${lesson.outputs}`),
    el(
      "span",
      "",
      `${lesson.steps?.length ?? 0} steps · ${lesson.references?.length ?? 0} sources`,
    ),
  );
  card.append(facts);
  const open = el("a", "lib-card-open", "Open lesson →");
  open.href = `/library/lesson/${encodeURIComponent(lesson.id)}`;
  card.append(open);
  if (lesson.linkedFloors?.length) {
    const links = el("div", "lib-academy-links");
    for (const floor of lesson.linkedFloors.slice(0, 8)) {
      const a = el("a", "lib-proc-chip", `${floor.code} · ${floor.title}`);
      a.href = `/library/floor/${encodeURIComponent(floor.code)}`;
      links.append(a);
    }
    card.append(el("small", "lib-proc-role", "Registered floors"), links);
  }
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
    const a = el("a", "lib-proc-chip", `${process.id} · ${process.title}`);
    a.href = `/library/process/${encodeURIComponent(process.id)}`;
    grid.append(a);
  }
  box.append(grid);
  return box;
}

export function renderLessonPage(lesson, tab = "overview") {
  const box = el("section", "lib-academy-process");
  const card = el("article", "lib-card lib-academy-card");
  card.append(
    el("small", "lib-code-tag", lesson.category),
    el("h2", "", lesson.title),
  );
  if (tab === "overview") {
    card.append(el("p", "lib-summary-copy", lesson.lesson));
    const facts = el("div", "lib-academy-facts");
    facts.append(
      el("span", "", `Input · ${lesson.inputs}`),
      el("span", "", `Output · ${lesson.outputs}`),
      el("span", "", `Checks · ${(lesson.checks ?? []).join(" · ")}`),
    );
    card.append(facts);
  } else if (tab === "steps") {
    const list = el("ol", "lib-mat-list");
    for (const step of lesson.steps ?? []) list.append(el("li", "", step));
    card.append(list);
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
  if (lesson.linkedFloors?.length) {
    const links = el("div", "lib-academy-links");
    for (const floor of lesson.linkedFloors) {
      const link = el("a", "lib-card", `${floor.code} · ${floor.title}`);
      link.href = `/library/floor/${encodeURIComponent(floor.code)}`;
      links.append(link);
    }
    box.append(el("h3", "lib-section-title", "Registered floors"), links);
  }
  if (lesson.processes?.length) {
    const links = el("div", "lib-academy-links");
    for (const process of lesson.processes.slice(0, 24)) {
      const link = el("a", "lib-card", `${process.id} · ${process.title}`);
      link.href = `/library/process/${encodeURIComponent(process.id)}`;
      links.append(link);
    }
    box.append(
      el("h3", "lib-section-title", "Registered process routes"),
      links,
    );
  }
  return box;
}
