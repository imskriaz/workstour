import { element, renderDescription } from "./status-detail.js";

// Read the same public fields as the board. Keep the controls mounted while
// polling so a live update cannot discard a search or its keyboard focus.
const sources = {
  Results: (data) =>
    data.checks.map((c) => [c.check, c.date, c.result, c.report]),
  Audits: (data) => data.testCatalog.map((a) => [a.name, a.command, a.covers]),
  Milestones: (data) =>
    data.milestones.map((m) => [m.title, m.status, m.gate, m.description]),
  Queue: (data) =>
    (data.handover?.queue ?? []).map((title, i) => [i + 1 + ". " + title]),
  Plan: (data) =>
    data.planOutline.flatMap((s) =>
      (s.entries?.length ? s.entries : [""]).map((line) => [s.title, "", line]),
    ),
};

export function projectRecords(
  data,
  initialSource = "Results",
  { currentTitle = "" } = {},
) {
  const section = element("section", "project-records");
  const head = element("div", "records-head");
  const heading = element("h3", "", "Project records");
  const count = element("output", "records-count");
  head.append(heading, count);

  const controls = element("div", "record-filters");
  const source = element("select");
  source.setAttribute("aria-label", "Record type");
  for (const name of Object.keys(sources)) source.add(new Option(name, name));
  if (Object.hasOwn(sources, initialSource)) source.value = initialSource;
  const query = element("input");
  query.type = "search";
  query.placeholder = "Search records";
  query.setAttribute("aria-label", query.placeholder);
  const list = element("ul", "records-list");
  const normalize = (s) =>
    String(s ?? "")
      .toLowerCase()
      .trim();

  function render() {
    const terms = normalize(query.value).split(/\s+/).filter(Boolean);
    const raw = sources[source.value](data);
    // Avoid duplicating the active Results entry already shown at the top.
    const records =
      source.value === "Results" && currentTitle && !terms.length
        ? raw.filter(([title]) => title !== currentTitle)
        : raw;
    const matches = records.filter((row) => {
      if (!terms.length) return true;
      const text = normalize(row.join(" "));
      return terms.every((term) => text.includes(term));
    });
    count.textContent = matches.length
      ? `${matches.length} / ${records.length}`
      : "No matches";
    list.replaceChildren(
      ...matches.map(([title, meta, body, note]) => {
        const item = element("li", "rec-row");
        if (!body && !note) {
          const row = element("div", "rec-static");
          row.append(element("strong", "rec-title", title));
          if (meta) row.append(element("span", "rec-meta", meta));
          item.append(row);
          return item;
        }
        const det = element("details", "rec-item");
        const sum = element("summary", "rec-summary");
        const top = element("div", "rec-top");
        top.append(element("strong", "rec-title", title));
        const sub = element("div", "rec-sub");
        if (meta) sub.append(element("span", "rec-meta", meta));
        if (note) sub.append(element("span", "rec-tag", note));
        sum.append(top);
        if (sub.childElementCount) sum.append(sub);
        const bodyEl = element("div", "rec-body");
        if (body) {
          const desc = element("p", "status-detail-description rec-desc");
          renderDescription(desc, body, { collapse: false });
          bodyEl.append(desc);
        }
        det.append(sum, bodyEl);
        item.append(det);
        return item;
      }),
    );
  }
  source.addEventListener("change", () => {
    query.value = "";
    render();
  });
  query.addEventListener("input", render);
  controls.append(source, query);
  section.append(head, controls, list);
  render();
  return {
    section,
    update(next, nextCurrent = currentTitle) {
      data = next;
      currentTitle = nextCurrent;
      render();
    },
  };
}
