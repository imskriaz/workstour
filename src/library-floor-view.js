// Compact Floor Overview & full-width filterable register table for /library/floor/:code.
import { el, kpiStrip } from "./library-home.js";
import { objectStatusLabel } from "./status-object.js";
import { renderCompactProcessTree } from "./library-process-tree.js";

const FLOOR_CATS = [
  ["all", "All"],
  ["machine", "Mach"],
  ["equipment", "Equip"],
  ["role", "Role"],
  ["record", "Rec"],
];

export function drawFloorOverview({
  item,
  activeCat,
  infoCol,
  viewCol,
  split,
  mountViewer,
}) {
  const reviewed = item.objects.filter(
    (o) => o.lane === "software" || o.lane === "completed",
  ).length;
  const sections = item.sections ?? [
    ...new Set(item.objects.map((o) => o.section).filter(Boolean)),
  ];
  const metaBlock = el("div", "lib-entity-head-block");
  metaBlock.append(
    kpiStrip([
      [item.objects.length, "Objects"],
      [sections.length, "Sections"],
      [item.processes?.length ?? 0, "Processes"],
      [reviewed, "Reviewed"],
    ]),
  );
  mountViewer(viewCol);
  const pendingEl = viewCol.querySelector(":scope > .lib-view-pending");
  if (item.setup || pendingEl) {
    const line = el("div", "lib-entity-meta-row");
    if (item.setup)
      line.append(el("span", "lib-entity-setup", `Setup: ${item.setup}`));
    if (pendingEl) line.append(pendingEl);
    metaBlock.append(line);
  }
  infoCol.append(metaBlock);
  let filterCat = activeCat || "all";
  let filterText = "";
  const wide = el("div", "lib-ov-wide");
  const head = el("div", "lib-reg-head");
  const regTitle = el(
    "h2",
    "lib-section-title",
    `Floor register (${item.objects.length})`,
  );
  const controls = el("div", "lib-reg-controls");
  const chips = el("div", "lib-reg-chips");
  const search = el("input", "lib-ptree-filter");
  search.type = "search";
  search.placeholder = "Filter…";
  search.setAttribute("aria-label", "Filter floor register");
  controls.append(chips, search);
  head.append(regTitle, controls);

  const table = el("table", "lib-table lib-reg-table");
  table.innerHTML =
    '<thead><tr><th>Code</th><th>Object</th><th class="is-num">Qty</th><th class="col-status">Status</th></tr></thead>';
  const columns = table.tHead.rows[0].cells.length;
  const wrap = el("div", "lib-table-scroll");
  wrap.append(table);

  const drawRows = () => {
    const q = filterText.trim().toLowerCase();
    const groups = new Map();
    const groupCounts = new Map();
    let shown = 0;
    for (const o of item.objects) {
      if (filterCat !== "all" && o.category !== filterCat) continue;
      if (
        q &&
        !`${o.objectCode || ""} ${o.title} ${o.category} ${o.section || ""}`
          .toLowerCase()
          .includes(q)
      )
        continue;
      shown++;
      const section = o.section || "Other objects";
      if (!groups.has(section)) {
        const group = el("tbody");
        const heading = el("th", "col-sec");
        heading.scope = "rowgroup";
        heading.colSpan = columns;
        const countEl = el("span", "lib-sec-count", "0");
        heading.append(el("span", "lib-sec-label", section), countEl);
        group.insertRow().append(heading);
        groups.set(section, group);
        groupCounts.set(section, { el: countEl, count: 0 });
      }
      const counter = groupCounts.get(section);
      counter.count++;
      counter.el.textContent = String(counter.count);
      const tr = el("tr");
      const codeTd = el("td", "col-code");
      const codeText =
        o.objectCode || (o.category || "OBJ").slice(0, 3).toUpperCase();
      codeTd.append(
        el("span", `lib-code-tag is-${o.category || "object"}`, codeText),
      );
      const nameTd = el("td", "col-name");
      const link = el("a", "", o.title);
      link.href = `/library/object/${encodeURIComponent(o.id)}`;
      nameTd.append(link);
      const qtyTd = el("td", "col-qty is-num", String(o.count));
      const stTd = el("td", "col-status");
      const statusText = objectStatusLabel(o);
      const st = el("span", "lib-status-tag");
      st.dataset.lane = o.lane;
      st.title = statusText;
      st.setAttribute("aria-label", statusText);
      st.append(el("span", "lib-status-word", statusText));
      stTd.append(st);
      tr.append(codeTd, nameTd, qtyTd, stTd);
      groups.get(section).append(tr);
    }
    table.replaceChildren(table.tHead, ...groups.values());
    if (!shown) {
      const emptyTr = el("tr", "is-empty");
      const td = el("td", "lib-muted", "No matching objects on this floor.");
      td.colSpan = columns;
      emptyTr.append(td);
      table.createTBody().append(emptyTr);
    }
    regTitle.textContent =
      shown === item.objects.length
        ? `Floor register (${item.objects.length})`
        : `Floor register (${shown}/${item.objects.length})`;
  };

  for (const [key, label] of FLOOR_CATS) {
    const btn = el("button", "lib-reg-chip", label);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(key === filterCat));
    btn.onclick = () => {
      filterCat = key;
      for (const b of chips.querySelectorAll("button"))
        b.setAttribute("aria-pressed", String(b === btn));
      drawRows();
    };
    chips.append(btn);
  }
  search.oninput = () => {
    filterText = search.value;
    drawRows();
  };
  drawRows();

  wide.append(head, wrap);
  if (item.processes?.length)
    wide.append(renderCompactProcessTree("Process tree", item.processes));
  split.append(infoCol, viewCol, wide);
  return split;
}
