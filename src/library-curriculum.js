// Balanced 3-column Curriculum module cards & Formula tiles for /library home.
import { el } from "./library-home.js";

export function renderCurriculumDirectory(curriculum = [], withHeading = true) {
  const section = el("section", "lib-curriculum");
  section.id = "curriculum";
  if (withHeading) {
    const headRow = el("div", "lib-sec-head-row");
    headRow.append(
      el(
        "h2",
        "lib-section-title",
        `Teaching · Curriculum (${curriculum.length} modules)`,
      ),
      Object.assign(el("a", "lib-show-all-link", "Show all →"), {
        href: "/library/modules",
      }),
    );
    section.append(headRow);
  }
  const grid = el("div", "lib-grid lib-three-grid");
  for (const item of curriculum) {
    const card = el("a", "lib-card lib-curriculum-card");
    card.href = `/library/curriculum/${encodeURIComponent(item.id)}`;
    card.title = `${item.code || `M${item.id}`} · ${item.title}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag is-curriculum", item.code || `M${item.id}`),
      el("span", "lib-status-tag", item.roleTrack),
    );
    card.append(
      head,
      el("h3", "", item.title),
      el(
        "p",
        "",
        (() => {
          const ch = item.chapterCount ?? item.submodules?.length ?? 0;
          const lc = item.lessonIds?.length ?? 0;
          const fc = item.formulaIds?.length ?? 0;
          const topics = item.topicCount ?? item.topics?.length ?? 0;
          const folders = item.folders?.length ?? 0;
          return `${topics} topics · ${ch} chapters · ${lc} ${lc === 1 ? "lesson" : "lessons"} · ${fc} ${fc === 1 ? "formula" : "formulas"} · ${folders} folders`;
        })(),
      ),
    );
    grid.append(card);
  }
  section.append(grid);
  return section;
}

export function renderFormulaStrip(formulas = []) {
  const section = el("section", "lib-formulas-sec");
  section.id = "formulas";
  section.append(
    el("h2", "lib-section-title", `Formulas (${formulas.length})`),
  );
  const grid = el("div", "lib-grid lib-three-grid lib-formula-grid");
  for (const f of formulas) {
    const card = el("a", "lib-card lib-formula-card");
    card.href = `/library/formula/${encodeURIComponent(f.id)}`;
    card.title = `${f.code ?? f.id} · ${f.name}: ${f.expression}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag is-formula", f.code || "F"),
      el("span", "lib-status-tag", f.units || "—"),
    );
    card.append(
      head,
      el("h3", "", f.name),
      el("code", "lib-formula-expr", f.expression),
    );
    grid.append(card);
  }
  section.append(grid);
  return section;
}
