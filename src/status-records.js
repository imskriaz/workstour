import { element } from "./status-detail.js";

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

export function projectRecords(data, initialSource = "Results") {
  const section = element("section", "project-records");
  const heading = element("h3", "", "Project records");
  const controls = element("div", "record-filters");
  const source = element("select");
  source.setAttribute("aria-label", "Record type");
  for (const name of Object.keys(sources)) source.add(new Option(name, name));
  if (Object.hasOwn(sources, initialSource)) source.value = initialSource;
  const query = element("input");
  query.type = "search";
  query.placeholder = "Search records";
  query.setAttribute("aria-label", query.placeholder);
  const count = element("output");
  const list = element("ul");
  const normalize = (s) => s.toLowerCase().trim();
  function render() {
    const terms = normalize(query.value).split(/\s+/);
    const records = sources[source.value](data);
    const matches = records.filter((row) => {
      const text = normalize(row.join(" "));
      return terms.every((term) => text.includes(term));
    });
    count.textContent = matches.length
      ? matches.length + " of " + records.length
      : "No matches";
    list.replaceChildren(
      ...matches.map(([title, meta, body, note]) => {
        const item = element("li");
        item.append(element("strong", "", title));
        if (meta) item.append(element("small", "", meta));
        if (body) item.append(element("p", "", body));
        if (note) item.append(element("small", "", note));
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
  section.append(heading, controls, count, list);
  render();
  return {
    section,
    update(next) {
      data = next;
      render();
    },
  };
}
