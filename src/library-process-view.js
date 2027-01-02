// Compact 2-column Process Overview renderer for /library/process/:id,
// horizontal From → To bar, single KPI strip, zero duplicated summary rail.
import { el, kpiStrip } from "./library-home.js";
import { makeRefNode } from "./library-doc.js";
import { renderProcessFlowTree } from "./library-process-tree.js";

function floorCard(roleLabel, ref, fallbackId, kind) {
  const href = ref?.code ? `/library/floor/${ref.code}` : "";
  const card = href
    ? el("a", `lib-proc-node is-${kind}`)
    : el("div", `lib-proc-node is-${kind}`);
  if (href) card.href = href;
  const meta = el("div", "lib-proc-node-meta");
  meta.append(
    el("small", "lib-proc-role", roleLabel),
    el("span", "lib-code-tag is-floor", ref?.code ?? `F${fallbackId}`),
  );
  if (href)
    card.title = `${roleLabel}: ${ref.code} · ${ref.title} (${ref.clusterCode} · ${ref.buildingCode ?? "Park"})`;
  card.append(
    meta,
    el(
      "strong",
      "lib-proc-node-title",
      ref ? ref.title : `Floor ${fallbackId}`,
    ),
    el(
      "span",
      "lib-proc-loc lib-muted",
      ref ? `${ref.clusterCode} · ${ref.buildingCode ?? "Park"}` : "Unlinked",
    ),
  );
  return card;
}

function objectFold(title, objects, total, floorRef) {
  const det = el("details", `lib-ov-fold${!total ? " is-empty-fold" : ""}`);
  const summary = el("summary", "lib-ov-fold-head", title);
  summary.append(el("span", "lib-directory-count", total));
  det.append(summary);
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
    const node = makeRefNode(
      typeof ref === "object" ? ref?.url || "" : "",
      typeof ref === "string" ? ref : ref?.title || ref?.url || "",
      typeof ref === "object" ? ref?.note || "" : "",
    );
    if (!node) continue;
    const li = el("li");
    li.append(node);
    ul.append(li);
  }
  return ul;
}

export function drawProcessOverview(item, split, infoCol, viewCol) {
  const flow = el("div", "lib-proc-flow is-horizontal is-pipeline");
  const arrow = el("div", "lib-proc-arrow");
  arrow.append(
    el("span", "lib-proc-arrow-glyph", "→"),
    el("span", "lib-status-tag lib-proc-kind", item.type),
  );
  flow.append(
    floorCard("From", item.fromFloor, item.from, "from"),
    arrow,
    floorCard("To", item.toFloor, item.to, "to"),
  );

  infoCol.append(
    flow,
    kpiStrip([
      [item.type, "Kind"],
      [item.fromObjectTotal ?? 0, "Origin"],
      [item.toObjectTotal ?? 0, "Dest"],
      [item.relatedProcesses?.length ?? 0, "Flows"],
    ]),
  );
  if (!item.content?.lesson && item.description)
    infoCol.append(el("p", "lib-summary-copy", item.description));

  const folds = el("div", "lib-ov-folds lib-fold-block");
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
      `From ${item.fromFloor?.code ?? item.from}`,
      item.fromObjects ?? [],
      item.fromObjectTotal ?? 0,
      item.fromFloor,
    ),
    objectFold(
      `To ${item.toFloor?.code ?? item.to}`,
      item.toObjects ?? [],
      item.toObjectTotal ?? 0,
      item.toFloor,
    ),
  );
  if (item.relatedProcesses?.length) {
    const relDet = el("details", "lib-ov-fold");
    const relSum = el("summary", "lib-ov-fold-head", "Connected flows");
    relSum.append(
      el("span", "lib-directory-count", item.relatedProcesses.length),
    );
    relDet.append(relSum);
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
  if (item.modules?.length) {
    const modDet = el("details", "lib-ov-fold");
    const modSum = el("summary", "lib-ov-fold-head", "Modules");
    modSum.append(el("span", "lib-directory-count", item.modules.length));
    const modBody = el("div", "lib-ov-fold-body");
    const modChips = el("div", "lib-proc-chips");
    for (const m of item.modules) {
      const a = el("a", "lib-proc-chip");
      a.href = `/library/curriculum/${encodeURIComponent(m.id)}`;
      a.append(
        el("span", "lib-code-tag is-curriculum", m.code),
        el("span", "lib-proc-chip-name", m.title),
      );
      modChips.append(a);
    }
    modBody.append(modChips);
    modDet.append(modSum, modBody);
    folds.append(modDet);
  }
  infoCol.append(folds, renderProcessFlowTree(item));
  split.append(infoCol, viewCol);
  return split;
}
