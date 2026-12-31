// Collapsible interactive Process Trees for /library home (#processes),
// /library/process/:id (upstream → sections/objects → downstream) and
// Campus / Floor pages (incoming ← / outgoing →).
import { el } from "./library-home.js";

function procRow(p, prefix = "") {
  const row = el("a", "lib-card lib-process-card is-row");
  row.href = `/library/process/${p.id}`;
  const code = p.shortId ?? p.id;
  const route = `${p.fromCode ?? p.from}→${p.toCode ?? p.to}`;
  row.title = `${code} · ${p.title} (${route}${p.type ? ` · ${p.type}` : ""})`;
  row.append(
    el("span", "lib-code-tag is-process", code),
    el("span", "lib-proc-row-title", `${prefix}${p.title}`),
    el("small", "lib-proc-row-route", route),
  );
  return row;
}

function bindAccordion(det, groupSelector, host, disabled = false) {
  det.addEventListener("toggle", () => {
    if (!det.open || disabled) return;
    for (const other of host.querySelectorAll(groupSelector))
      if (other !== det) other.open = false;
  });
}

export function renderProcessTree({
  processes = [],
  title = "Process flows",
  showHeader = true,
  flatCompact = false,
}) {
  const wrap = el("section", "lib-ptree-section");
  wrap.id = "process-tree";
  const head = el("div", "lib-ptree-head");
  if (showHeader) {
    head.append(
      el("h2", "lib-section-title", `${title} (${processes.length})`),
    );
  }
  const filter = el("input", "lib-ptree-filter");
  filter.type = "search";
  filter.placeholder = "Filter process tree…";
  filter.setAttribute("aria-label", "Filter process tree");
  head.append(filter);
  const treeHost = el("div", "lib-ptree");
  wrap.append(head, treeHost);

  function draw(q = "") {
    treeHost.replaceChildren();
    const needle = q.trim().toLowerCase();
    if (flatCompact) {
      const matched = processes.filter((p) => {
        if (!needle) return true;
        return `${p.shortId ?? p.id} ${p.id} ${p.title} ${p.type} ${p.fromCode ?? p.from} ${p.toCode ?? p.to} ${p.campusCode ?? ""} ${p.campusTitle ?? ""}`
          .toLowerCase()
          .includes(needle);
      });
      if (!matched.length) {
        treeHost.append(el("p", "lib-muted", "No matching processes."));
        return;
      }
      const listBox = el("div", "lib-proc-flat-list");
      for (const p of matched.slice(0, 200)) listBox.append(procRow(p));
      treeHost.append(listBox);
      if (matched.length > 200) {
        const more = el(
          "button",
          "lib-btn quiet lib-load-more-row",
          `Show all ${matched.length} rows`,
        );
        more.type = "button";
        more.onclick = () => {
          listBox.replaceChildren(...matched.map((p) => procRow(p)));
          more.remove();
        };
        treeHost.append(more);
      }
      return;
    }
    const byType = new Map();
    let shown = 0;
    for (const p of processes) {
      const hay =
        `${p.shortId ?? p.id} ${p.id} ${p.title} ${p.type} ${p.fromCode ?? p.from} ${p.toCode ?? p.to} ${p.campusCode ?? ""} ${p.campusTitle ?? ""}`.toLowerCase();
      if (needle && !hay.includes(needle)) continue;
      const typeKey = p.type || "material";
      if (!byType.has(typeKey)) byType.set(typeKey, new Map());
      const byCampus = byType.get(typeKey);
      const campusKey = `${p.campusCode ?? "GLOBAL"} · ${p.campusTitle ?? "Global Commons"}`;
      if (!byCampus.has(campusKey)) byCampus.set(campusKey, []);
      byCampus.get(campusKey).push(p);
      shown++;
    }
    if (!shown) {
      treeHost.append(el("p", "lib-muted", "No matching processes."));
      return;
    }
    for (const [typeKey, byCampus] of [...byType.entries()].sort()) {
      const count = [...byCampus.values()].reduce((n, l) => n + l.length, 0);
      const typeDet = el("details", "lib-ptree-branch");
      typeDet.open = Boolean(needle);
      bindAccordion(
        typeDet,
        ":scope > .lib-ptree-branch",
        treeHost,
        Boolean(needle),
      );
      const sum = el("summary");
      sum.append(
        el("span", "lib-status-tag", typeKey),
        el(
          "strong",
          "",
          `${typeKey[0].toUpperCase()}${typeKey.slice(1)} flows`,
        ),
        el("small", "lib-muted", `${count}`),
      );
      typeDet.append(sum);
      const children = el("div", "lib-ptree-kids");
      for (const [campusLabel, list] of [...byCampus.entries()].sort()) {
        const cDet = el("details", "lib-ptree-sub");
        cDet.open = Boolean(needle);
        bindAccordion(
          cDet,
          ":scope > .lib-ptree-sub",
          children,
          Boolean(needle),
        );
        const cSum = el("summary");
        cSum.append(
          el("span", "", campusLabel),
          el("small", "lib-muted", `${list.length}`),
        );
        const listBox = el("div", "lib-grid lib-process-grid");
        for (const p of list) listBox.append(procRow(p));
        cDet.append(cSum, listBox);
        children.append(cDet);
      }
      typeDet.append(children);
      treeHost.append(typeDet);
    }
  }

  filter.oninput = () => draw(filter.value);
  draw();
  return wrap;
}

export function renderCompactProcessTree(heading, processes = []) {
  const sec = el("section", "lib-proc-block");
  const head = el("div", "lib-proc-head");
  head.append(
    el("h2", "lib-section-title", `${heading} (${processes.length})`),
  );
  sec.append(head);
  const incoming = processes.filter((p) => p.direction === "in");
  const outgoing = processes.filter((p) => p.direction === "out");
  const other = processes.filter(
    (p) => p.direction !== "in" && p.direction !== "out",
  );
  const host = el("div", "lib-ptree is-compact");
  const groups = [
    ["Incoming ←", incoming, "← "],
    ["Outgoing →", outgoing, "→ "],
    ["Linked flows", other, ""],
  ].filter(([, list]) => list.length);
  groups.forEach(([label, list, prefix]) => {
    const det = el("details", "lib-ptree-branch");
    det.open = false;
    bindAccordion(det, ":scope > .lib-ptree-branch", host);
    const sum = el("summary");
    sum.append(
      el("strong", "", label),
      el("small", "lib-muted", `${list.length}`),
    );
    const box = el("div", "lib-ptree-leaves");
    for (const p of list) box.append(procRow(p, prefix));
    det.append(sum, box);
    host.append(det);
  });
  sec.append(host);
  return sec;
}

function sectionBranch(roleLabel, floorRef, fallbackId, sections = []) {
  const det = el("details", "lib-ptree-sub");
  det.open = false;
  const sum = el("summary");
  sum.append(
    el("span", "lib-proc-role", roleLabel),
    el(
      "strong",
      "",
      floorRef ? `${floorRef.code} · ${floorRef.title}` : `Floor ${fallbackId}`,
    ),
    el("small", "lib-muted", `${sections.length} sec`),
  );
  det.append(sum);
  const kids = el("div", "lib-ptree-kids");
  if (floorRef?.code) {
    const floorLink = el("a", "lib-ptree-leaf");
    floorLink.href = `/library/floor/${floorRef.code}`;
    floorLink.append(
      el("span", "lib-code-tag", floorRef.code),
      el("span", "lib-ptree-name", `Open floor ${floorRef.title}`),
    );
    kids.append(floorLink);
  }
  for (const s of sections) {
    const sDet = el("details", "lib-ptree-sub");
    const sSum = el("summary");
    sSum.append(
      el("span", "", s.section),
      el("small", "lib-muted", `${s.total}`),
    );
    const leaves = el("div", "lib-ptree-leaves");
    for (const o of s.objects) {
      const a = el("a", "lib-ptree-leaf");
      a.href = `/library/object/${encodeURIComponent(o.id)}`;
      a.append(
        el(
          "span",
          "lib-code-tag",
          o.objectCode || o.category.slice(0, 3).toUpperCase(),
        ),
        el("span", "lib-ptree-name", o.title),
        el("small", "lib-muted", `×${o.count}`),
      );
      leaves.append(a);
    }
    sDet.append(sSum, leaves);
    kids.append(sDet);
  }
  det.append(kids);
  return det;
}

export function renderProcessFlowTree(item) {
  const wrap = el("section", "lib-proc-block");
  wrap.append(el("h2", "lib-section-title", "Process hierarchy tree"));
  const tree = el("div", "lib-ptree");
  if (item.upstream?.length) {
    const up = el("details", "lib-ptree-branch");
    up.open = false;
    bindAccordion(up, ":scope > .lib-ptree-branch", tree);
    up.append(Object.assign(el("summary"), {}));
    up.firstChild.append(
      el("span", "lib-status-tag", "Upstream"),
      el("strong", "", `Feeds ${item.fromFloor?.code ?? `Floor ${item.from}`}`),
      el("small", "lib-muted", `${item.upstream.length}`),
    );
    const list = el("div", "lib-ptree-leaves");
    for (const p of item.upstream) list.append(procRow(p, "← "));
    up.append(list);
    tree.append(up);
  }
  const active = el("details", "lib-ptree-branch is-active");
  active.open = false;
  bindAccordion(active, ":scope > .lib-ptree-branch", tree);
  const aSum = el("summary");
  aSum.append(
    el("span", "lib-code-tag", item.id),
    el("strong", "", `${item.title} (${item.type})`),
  );
  const aKids = el("div", "lib-ptree-kids");
  aKids.append(
    sectionBranch("Origin", item.fromFloor, item.from, item.fromSections ?? []),
    sectionBranch("Target", item.toFloor, item.to, item.toSections ?? []),
  );
  active.append(aSum, aKids);
  tree.append(active);
  if (item.downstream?.length) {
    const down = el("details", "lib-ptree-branch");
    down.open = false;
    bindAccordion(down, ":scope > .lib-ptree-branch", tree);
    const dSum = el("summary");
    dSum.append(
      el("span", "lib-status-tag", "Downstream"),
      el("strong", "", `From ${item.toFloor?.code ?? `Floor ${item.to}`}`),
      el("small", "lib-muted", `${item.downstream.length}`),
    );
    const list = el("div", "lib-ptree-leaves");
    for (const p of item.downstream) list.append(procRow(p, "→ "));
    down.append(dSum, list);
    tree.append(down);
  }
  wrap.append(tree);
  return wrap;
}
