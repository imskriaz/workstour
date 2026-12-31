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
  infoCol.append(
    kpiStrip([
      [item.objects.length, "Objects"],
      [sections.length, "Sections"],
      [item.processes?.length ?? 0, "Processes"],
      [reviewed, "Reviewed"],
    ]),
  );
  if (item.setup)
    infoCol.append(el("p", "lib-summary-copy", `Setup: ${item.setup}`));
  if (sections.length) {
    const secWrap = el("div", "lib-rel-tags");
    for (const s of sections.slice(0, 8)) {
      const tag = el("span", "lib-rel-tag");
      tag.append(el("small", "", "Sec"), el("span", "", s));
      secWrap.append(tag);
    }
    infoCol.append(secWrap);
  }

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
  search.placeholder = "Filter floor register…";
  search.setAttribute("aria-label", "Filter floor register");
  controls.append(chips, search);
  head.append(regTitle, controls);

  const table = el("table", "lib-table lib-reg-table");
  table.innerHTML =
    '<thead><tr><th>Code</th><th>Object</th><th>Type</th><th>Section</th><th class="is-num">Qty</th><th>Status</th></tr></thead>';
  const tbody = el("tbody");
  table.append(tbody);
  const wrap = el("div", "lib-table-scroll");
  wrap.append(table);

  const drawRows = () => {
    const q = filterText.trim().toLowerCase();
    tbody.replaceChildren();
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
      const typeTd = el("td", "col-type", o.category);
      const secTd = el("td", "col-sec", o.section || "—");
      const qtyTd = el("td", "col-qty is-num", String(o.count));
      const stTd = el("td", "col-status");
      const st = el("span", "lib-status-tag", objectStatusLabel(o));
      st.dataset.lane = o.lane;
      stTd.append(st);
      tr.append(codeTd, nameTd, typeTd, secTd, qtyTd, stTd);
      tbody.append(tr);
    }
    if (!shown) {
      const emptyTr = el("tr", "is-empty");
      const td = el("td", "lib-muted", "No matching objects on this floor.");
      td.colSpan = 6;
      emptyTr.append(td);
      tbody.append(emptyTr);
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
  mountViewer(viewCol);
  split.append(infoCol, viewCol, wide);
  return split;
}
