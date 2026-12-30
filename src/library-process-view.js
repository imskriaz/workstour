// Two-column Process Overview renderer for /library/process/:id showing
// origin/destination floors, linked campuses, related objects on both floors,
// and connected upstream/downstream flows.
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
        ? `${ref.clusterCode} ${ref.clusterTitle} · ${ref.buildingCode}`
        : "Not linked to a floor code",
    ),
  );
  return card;
}

function objectChips(title, objects, total, floorRef) {
  const sec = el("section", "lib-proc-block");
  const head = el("div", "lib-proc-head");
  head.append(el("h2", "lib-section-title", title));
  if (floorRef?.code) {
    const all = el(
      "a",
      "lib-proc-more",
      total > objects.length ? `All ${total} →` : `Floor ${floorRef.code} →`,
    );
    all.href = `/library/floor/${floorRef.code}`;
    head.append(all);
  }
  sec.append(head);
  if (!objects.length) {
    sec.append(el("p", "lib-muted", "No objects registered on this floor."));
    return sec;
  }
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
  sec.append(grid);
  return sec;
}

function processGuide(content) {
  if (!content) return null;
  const section = el("section", "lib-proc-block lib-proc-guide");
  section.append(
    el("h2", "lib-section-title", "Academic and operating guide"),
    el("p", "lib-summary-copy", content.lesson),
  );
  const facts = el("div", "lib-proc-guide-facts");
  for (const [label, value] of [
    ["Academic category", content.category],
    ["Discipline", content.discipline],
    ["Inputs", content.inputs],
    ["Outputs", content.outputs],
    ["Controls", content.checks?.join(" · ")],
  ]) {
    const tile = el("div", "lib-proc-guide-fact");
    tile.append(el("small", "lib-proc-role", label), el("span", "", value));
    facts.append(tile);
  }
  section.append(facts);
  const sequence = el("details", "lib-proc-guide-detail");
  sequence.open = false;
  sequence.append(
    el("summary", "", `Sequence · ${content.steps?.length ?? 0}`),
  );
  const steps = el("ol", "lib-proc-guide-list");
  for (const step of content.steps ?? []) steps.append(el("li", "", step));
  sequence.append(steps);
  section.append(sequence);
  const refs = el("details", "lib-proc-guide-detail");
  refs.append(
    el(
      "summary",
      "",
      `Academic references · ${content.references?.length ?? 0}`,
    ),
  );
  const list = el("ul", "lib-proc-guide-list");
  for (const reference of content.references ?? [])
    list.append(el("li", "", reference));
  refs.append(list);
  section.append(refs);
  return section;
}

export function drawProcessOverview(
  item,
  sideSummary,
  split,
  infoCol,
  viewCol,
) {
  const flow = el("div", "lib-proc-flow");
  const arrow = el("div", "lib-proc-arrow");
  const guide = processGuide(item.content);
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
  infoCol.append(el("p", "lib-summary-copy", item.description));
  if (guide) infoCol.append(guide);
  infoCol.append(
    flow,
    renderProcessFlowTree(item),
    objectChips(
      `Linked objects · ${item.fromFloor?.code ?? `Floor ${item.from}`} (origin)`,
      item.fromObjects ?? [],
      item.fromObjectTotal ?? 0,
      item.fromFloor,
    ),
    objectChips(
      `Linked objects · ${item.toFloor?.code ?? `Floor ${item.to}`} (destination)`,
      item.toObjects ?? [],
      item.toObjectTotal ?? 0,
      item.toFloor,
    ),
  );

  if (item.relatedProcesses?.length) {
    const rel = el("div", "lib-proc-chips");
    for (const p of item.relatedProcesses) {
      const chip = el("a", "lib-proc-chip");
      chip.href = `/library/process/${p.id}`;
      chip.append(
        el("span", "lib-code-tag", p.shortId ?? p.id),
        el("span", "lib-proc-chip-name", p.title),
        el("small", "lib-muted", `${p.fromCode}→${p.toCode}`),
      );
      rel.append(chip);
    }
    infoCol.append(el("h2", "lib-section-title", "Connected flows"), rel);
  }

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
          (item.campuses ?? []).map((c) => c.code).join(", ") || "—",
        ],
        [
          "Linked objects",
          (item.fromObjectTotal ?? 0) + (item.toObjectTotal ?? 0),
        ],
      ],
      { label: "Browse all processes", href: "/library#processes" },
    ),
  );
  split.append(infoCol, viewCol);
  return split;
}
