// Compact 2-column Process Overview renderer for /library/process/:id,
// merging operational route, academic lessons, formulas and references cleanly.
import { el } from "./library-home.js";
import { renderProcessFlowTree } from "./library-process-tree.js";

function floorCard(roleLabel, ref, fallbackId) {
  const href = ref?.code ? `/library/floor/${ref.code}` : "";
  const card = href ? el("a", "lib-proc-node") : el("div", "lib-proc-node");
  if (href) card.href = href;
  card.append(
    el("small", "lib-proc-role", roleLabel),
    el(
      "strong",
      "",
      ref ? `${ref.code} · ${ref.title}` : `Floor ${fallbackId}`,
    ),
    el(
      "span",
      "lib-muted",
      ref
        ? `${ref.clusterCode} ${ref.clusterTitle} · ${ref.buildingCode ?? "Park"}`
        : "Not linked to a floor code",
    ),
  );
  return card;
}

function objectFold(title, objects, total, floorRef) {
  const det = el("details", "lib-ov-fold");
  det.append(el("summary", "lib-ov-fold-head", `${title} (${total})`));
  const body = el("div", "lib-ov-fold-body");
  if (!objects.length) {
    body.append(el("p", "lib-muted", "No objects registered on this floor."));
  } else {
    const grid = el("div", "lib-proc-chips");
    for (const o of objects) {
      const chip = el("a", "lib-proc-chip");
      chip.href = `/library/object/${encodeURIComponent(o.id)}`;
      chip.append(
        el(
          "span",
          "lib-code-tag",
          o.objectCode || o.category.slice(0, 3).toUpperCase(),
        ),
        el("span", "lib-proc-chip-name", o.title),
        el("small", "lib-muted", `×${o.count}`),
      );
      grid.append(chip);
    }
    body.append(grid);
    if (floorRef?.code && total > objects.length) {
      const all = el(
        "a",
        "lib-proc-more",
        `All ${total} on ${floorRef.code} →`,
      );
      all.href = `/library/floor/${floorRef.code}`;
      body.append(all);
    }
  }
  det.append(body);
  return det;
}

function renderRefsList(refs = []) {
  const ul = el("ul", "lib-ref-list");
  for (const ref of refs) {
    const li = el("li");
    if (typeof ref === "object" && ref?.url && /^https?:\/\//i.test(ref.url)) {
      const a = el("a", "lib-ref-link", ref.title || ref.url);
      a.href = ref.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.append(a);
    } else {
      li.append(
        document.createTextNode(
          typeof ref === "string" ? ref : ref?.title || ref?.url || "",
        ),
      );
    }
    ul.append(li);
  }
  return ul;
}

export function drawProcessOverview(
  item,
  sideSummary,
  split,
  infoCol,
  viewCol,
) {
  const stats = el("div", "lib-stats-row");
  for (const [v, l] of [
    [item.type, "Kind"],
    [item.fromFloor?.code ?? item.from, "From"],
    [item.toFloor?.code ?? item.to, "To"],
    [item.academicLessons?.length ?? 0, "Lessons"],
  ]) {
    const s = el("div", "lib-stat");
    s.append(el("b", "", String(v)), el("span", "", l));
    stats.append(s);
  }
  const flow = el("div", "lib-proc-flow");
  const arrow = el("div", "lib-proc-arrow");
  arrow.append(
    el("strong", "", "↓"),
    el("span", "lib-status-tag", item.type),
    el("small", "", item.title),
  );
  flow.append(
    floorCard("From floor", item.fromFloor, item.from),
    arrow,
    floorCard("To floor", item.toFloor, item.to),
  );

  infoCol.append(stats, el("p", "lib-summary-copy", item.description), flow);

  const folds = el("div", "lib-ov-folds");
  if (item.content) {
    const guideDet = el("details", "lib-ov-fold");
    guideDet.open = true;
    guideDet.append(
      el("summary", "lib-ov-fold-head", "Academic & operating guide"),
    );
    const body = el("div", "lib-ov-fold-body");
    if (item.content.lesson)
      body.append(el("p", "lib-mat-p", item.content.lesson));
    if (item.academicLessons?.length || item.formulas?.length) {
      const chips = el("div", "lib-proc-chips");
      for (const l of item.academicLessons ?? []) {
        const a = el("a", "lib-proc-chip");
        a.href = `/library/lesson/${encodeURIComponent(l.id)}`;
        a.append(
          el("span", "lib-code-tag is-lesson", l.code ?? l.id),
          el("span", "lib-proc-chip-name", l.title),
        );
        chips.append(a);
      }
      for (const f of item.formulas ?? []) {
        const a = el("a", "lib-proc-chip");
        a.href = `/library/formula/${encodeURIComponent(f.id)}`;
        a.append(
          el("span", "lib-code-tag is-formula", f.code ?? f.id),
          el("span", "lib-proc-chip-name", f.name),
        );
        chips.append(a);
      }
      body.append(chips);
    }
    if (item.content.steps?.length) {
      const ol = el("ol", "lib-mat-list");
      item.content.steps.forEach((s) => ol.append(el("li", "", s)));
      body.append(ol);
    }
    if (item.content.references?.length)
      body.append(renderRefsList(item.content.references));
    guideDet.append(body);
    folds.append(guideDet);
  }
  folds.append(
    objectFold(
      `Origin objects · ${item.fromFloor?.code ?? item.from}`,
      item.fromObjects ?? [],
      item.fromObjectTotal ?? 0,
      item.fromFloor,
    ),
    objectFold(
      `Destination objects · ${item.toFloor?.code ?? item.to}`,
      item.toObjects ?? [],
      item.toObjectTotal ?? 0,
      item.toFloor,
    ),
  );
  if (item.relatedProcesses?.length) {
    const relDet = el("details", "lib-ov-fold");
    relDet.append(
      el(
        "summary",
        "lib-ov-fold-head",
        `Connected flows (${item.relatedProcesses.length})`,
      ),
    );
    const body = el("div", "lib-ov-fold-body");
    const rel = el("div", "lib-proc-chips");
    for (const p of item.relatedProcesses) {
      const chip = el("a", "lib-proc-chip");
      chip.href = `/library/process/${p.id}`;
      chip.append(
        el("span", "lib-code-tag is-process", p.shortId ?? p.id),
        el("span", "lib-proc-chip-name", p.title),
        el("small", "lib-muted", `${p.fromCode}→${p.toCode}`),
      );
      rel.append(chip);
    }
    body.append(rel);
    relDet.append(body);
    folds.append(relDet);
  }
  infoCol.append(folds, renderProcessFlowTree(item));

  viewCol.append(
    sideSummary(
      "Process record",
      [
        ["ID", item.shortId ?? item.id],
        ["Kind", item.type],
        ["From", item.fromFloor?.code ?? item.from],
        ["To", item.toFloor?.code ?? item.to],
        [
          "Campuses",
          (item.campuses ?? []).map((c) => c.code).join(", ") || "Park",
        ],
        ["Lessons", item.academicLessons?.length ?? 0],
        ["Formulas", item.formulas?.length ?? 0],
      ],
      { label: "All processes", href: "/library#processes" },
    ),
  );
  split.append(infoCol, viewCol);
  return split;
}
