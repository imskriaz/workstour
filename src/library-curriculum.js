import { el } from "./library-home.js";

export function renderCurriculumDirectory(curriculum = [], meta = {}) {
  const section = el("section", "lib-curriculum");
  section.id = "curriculum";
  section.append(
    el(
      "h2",
      "lib-section-title",
      `LMS curriculum (${curriculum.length} modules)`,
    ),
    el(
      "p",
      "lib-summary-copy",
      "A complete fibre-to-garment directory with lessons, floor assignments, formulas and practical submissions.",
    ),
  );
  const grid = el("div", "lib-grid");
  for (const item of curriculum) {
    const card = el("article", "lib-card lib-curriculum-card");
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", item.id),
      el("span", "lib-status-tag", item.roleTrack),
    );
    card.append(head, el("h3", "", item.title));
    if (item.pillars?.length)
      card.append(el("small", "lib-proc-role", item.pillars.join(" · ")));
    const count = item.topicCount ?? item.topics?.length ?? 0;
    card.append(
      el("small", "lib-proc-role", `${count} topic groups · 8 LMS folders`),
    );
    if (item.topics?.length) {
      const list = el("ol", "lib-curriculum-topics");
      for (const topic of item.topics)
        list.append(el("li", "", `${topic.id} · ${topic.title}`));
      card.append(list);
    }
    const details = el("dl", "lib-curriculum-details");
    const addDetail = (label, value) => {
      if (!value) return;
      details.append(el("dt", "", label), el("dd", "", value));
    };
    addDetail("Pillars", item.pillars?.join(" · "));
    addDetail("Assets", item.assets?.join(" · "));
    addDetail(
      "Folders",
      item.folders?.join(" · ") || meta.folders?.join(" · "),
    );
    if (item.tags) {
      addDetail(
        "Tags",
        Object.entries(item.tags)
          .map(([key, values]) => `${key} · ${(values ?? []).join(", ")}`)
          .join(" | "),
      );
    }
    if (details.children.length) card.append(details);
    const sourceModule = meta.masterDirectory?.find(
      (source) => source.moduleId === item.id,
    );
    if (sourceModule?.submodules?.length) {
      const chapters = el("details", "lib-curriculum-submodules");
      const summary = el(
        "summary",
        "",
        `Source chapters · ${sourceModule.submodules.length}`,
      );
      const chapterList = el("div", "lib-curriculum-chapters");
      for (const submodule of sourceModule.submodules) {
        const chapter = el("details", "lib-curriculum-chapter");
        chapter.append(
          el("summary", "", `${submodule.id} · ${submodule.title}`),
        );
        const body = el("div", "lib-curriculum-chapter-body");
        for (const [label, value] of [
          ["Lessons", submodule.lessons],
          ["3D assets", submodule.assets],
          ["Make · See · Remake", submodule.task],
        ])
          if (value) body.append(el("p", "", `${label} · ${value}`));
        chapter.append(body);
        chapterList.append(chapter);
      }
      chapters.append(summary, chapterList);
      card.append(chapters);
    }
    if (item.assignment) {
      const assignment = el("p", "lib-summary-copy");
      assignment.append(
        el("b", "", "Assignment · "),
        document.createTextNode(item.assignment),
      );
      card.append(assignment);
    }
    if (item.learningLoop) {
      const loop = el("div", "lib-academy-facts");
      loop.append(
        el("span", "", "See · 3D inspect"),
        el("span", "", "Make · configure"),
        el("span", "", "Remake · optimise"),
      );
      card.append(loop);
    }
    grid.append(card);
  }
  section.append(grid);
  if (meta.formulas?.length) {
    section.append(el("h3", "lib-section-title", "Formula quick reference"));
    const formulaGrid = el("div", "lib-grid");
    for (const formula of meta.formulas) {
      const card = el("article", "lib-card");
      card.append(
        el("h3", "", formula.name),
        el("code", "", formula.expression),
        el("small", "lib-proc-role", formula.units),
      );
      formulaGrid.append(card);
    }
    section.append(formulaGrid);
  }
  return section;
}
