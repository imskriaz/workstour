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
