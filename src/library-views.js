// Two-column Overview renderers & related tags row for Cluster, Campus,
// Building, Floor and Object pages, extracted from src/library.js.
import { installations } from "./status-installations.js";
import { mountObjectViewer } from "./status-viewer.js";
import { el, pctBar } from "./library-home.js";

function sideSummary(heading, rows, link) {
  const card = el("aside", "lib-side-card");
  card.append(el("h3", "lib-section-title", heading));
  const dl = el("dl", "lib-side-dl");
  for (const [k, v] of rows)
    if (v != null && v !== "")
      dl.append(el("dt", "", k), el("dd", "", String(v)));
  card.append(dl);
  if (link) {
    const a = el("a", "lib-btn quiet", link.label);
    a.href = link.href;
    card.append(a);
  }
  return card;
}

export function buildRelatedTags(type, item) {
  const tags = [];
  const seen = new Set();
  const push = (kind, label, href) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    tags.push({ kind, label, href });
  };
  if (type !== "cluster")
    push(
      "Cluster",
      "CL-01 · Textile & Garment",
      "/library/cluster/textile-garment",
    );
  if (
    ["building", "floor", "object"].includes(type) &&
    item.clusterSlug &&
    item.clusterSlug !== "commons"
  )
    push(
      "Campus",
      `${item.clusterCode} · ${item.clusterTitle}`,
      `/library/campus/${item.clusterSlug}`,
    );
  if (
    ["floor", "object"].includes(type) &&
    item.buildingCode &&
    item.clusterSlug &&
    item.clusterSlug !== "commons"
  )
    push(
      "Building",
      `${item.buildingCode} · ${item.buildingName}`,
      `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
    );
  if (type === "object" && item.floorCode)
    push("Floor", item.floorCode, `/library/floor/${item.floorCode}`);
  if (type === "object")
    for (const loc of (item.otherLocations ?? []).slice(0, 6))
      push(
        "Related",
        `${loc.clusterCode} · ${loc.floorCode} (${loc.count})`,
        `/library/object/${encodeURIComponent(loc.id)}`,
      );
  if (type === "floor")
    for (const sec of (item.sections ?? []).slice(0, 5))
      tags.push({ kind: "Section", label: sec, href: "" });
  return tags;
}

export function drawOverview({
  type,
  item,
  access,
  activeCat,
  inlinePages,
  pageStops,
  onOpenContent,
  onSetViewer,
}) {
  const split = el("div", "lib-ov-split");
  const infoCol = el("div", "lib-ov-info");
  const viewCol = el("div", "lib-ov-view");

  if (type === "cluster" && item.campuses) {
    const stats = el("div", "lib-stats-row");
    for (const [v, l] of [
      [item.campusCount, "Campuses"],
      [item.buildingCount, "Buildings"],
      [item.floorCount, "Floors"],
      [item.objectCount.toLocaleString("en"), "Objects"],
    ]) {
      const s = el("div", "lib-stat");
      s.append(el("b", "", String(v)), el("span", "", l));
      stats.append(s);
    }
    const grid = el("div", "lib-grid");
    for (const c of item.campuses) {
      const card = el("a", "lib-card");
      card.href = `/library/campus/${c.slug}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", c.code),
        el("span", "lib-status-tag", `${c.floorCount} floors`),
      );
      card.append(
        h,
        el("h3", "", c.title),
        el("p", "", `${c.buildingCount} buildings · ${c.stats.total} objects`),
        pctBar(c.stats.software + c.stats.accepted, c.stats.total),
      );
      grid.append(card);
    }
    infoCol.append(
      stats,
      el("h2", "lib-section-title", "Campuses in this cluster"),
      grid,
    );
    const snap = sideSummary(
      "Cluster snapshot",
      [
        ["Code", item.code],
        ["Campuses", item.campusCount],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.objectCount.toLocaleString("en")],
      ],
      { label: "Open live map", href: "/" },
    );
    if (access.signedIn || access.isAdmin) {
      const btn = el("button", "lib-btn", "Edit content");
      btn.type = "button";
      btn.onclick = onOpenContent;
      snap.append(btn);
    }
    viewCol.append(snap);
    split.append(infoCol, viewCol);
    return split;
  }

  if (type === "campus" || type === "cluster") {
    const stats = el("div", "lib-stats-row");
    for (const [v, l] of [
      [item.buildingCount, "Buildings"],
      [item.floorCount, "Floors"],
      [item.stats.total, "Objects"],
      [item.stats.software + item.stats.accepted, "Reviewed"],
    ]) {
      const s = el("div", "lib-stat");
      s.append(el("b", "", String(v)), el("span", "", l));
      stats.append(s);
    }
    const grid = el("div", "lib-grid");
    for (const b of item.buildings) {
      const bKey = b.key || `${item.slug}--${b.code}`;
      const card = el("a", "lib-card");
      card.href = `/library/building/${encodeURIComponent(bKey)}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", b.code),
        el(
          "span",
          "lib-status-tag",
          `${b.floorCount} ${b.floorCount === 1 ? "floor" : "floors"}`,
        ),
      );
      card.append(
        h,
        el("h3", "", b.name),
        el("p", "", `${b.stats.total} object groups`),
        pctBar(b.stats.software + b.stats.accepted, b.stats.total),
      );
      grid.append(card);
    }
    infoCol.append(stats, el("h2", "lib-section-title", "Buildings"), grid);
    const snap = sideSummary(
      "Campus overview",
      [
        ["Code", item.code],
        ["Cluster", "CL-01 Textile & Garment"],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.stats.total],
        ["Reviewed", item.stats.software + item.stats.accepted],
      ],
      { label: "↑ Cluster CL-01", href: "/library/cluster/textile-garment" },
    );
    snap.append(
      pctBar(item.stats.software + item.stats.accepted, item.stats.total),
    );
    viewCol.append(snap);
    split.append(infoCol, viewCol);
    return split;
  }

  if (type === "building") {
    const grid = el("div", "lib-grid");
    for (const f of item.floors) {
      const card = el("a", "lib-card");
      card.href = `/library/floor/${f.code}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", f.code),
        el(
          "span",
          "lib-status-tag",
          f.access.canView3d
            ? "3D open"
            : f.access.isFreeFloor
              ? "Free on login"
              : "Pass",
        ),
      );
      card.append(
        h,
        el("h3", "", f.title),
        el("p", "", `${f.setup} · ${f.stats.total} objects`),
      );
      grid.append(card);
    }
    infoCol.append(el("h2", "lib-section-title", "Floors"), grid);
    viewCol.append(
      sideSummary(
        "Building overview",
        [
          ["Building", `${item.code} · ${item.name}`],
          ["Campus", `${item.clusterCode} · ${item.clusterTitle}`],
          ["Floors", item.floors.length],
          ["Objects", item.stats.total],
          ["Reviewed", item.stats.software + item.stats.accepted],
        ],
        {
          label: `↑ Campus ${item.clusterCode}`,
          href: `/library/campus/${item.clusterSlug}`,
        },
      ),
    );
    split.append(infoCol, viewCol);
    return split;
  }

  if (type === "floor") {
    const table = el("table", "lib-table");
    table.innerHTML =
      "<thead><tr><th>Code</th><th>Object</th><th>Category</th><th>Section</th><th>Qty</th><th>Status</th></tr></thead>";
    const tbody = el("tbody");
    for (const o of item.objects) {
      if (activeCat !== "all" && o.category !== activeCat) continue;
      const tr = el("tr");
      const codeTd = el("td");
      codeTd.append(el("span", "lib-code-tag", o.objectCode || "—"));
      const nameTd = el("td");
      const link = el("a", "", o.title);
      link.href = `/library/object/${encodeURIComponent(o.id)}`;
      nameTd.append(link);
      const stTd = el("td");
      const st = el("span", "lib-status-tag", o.status);
      st.dataset.lane = o.lane;
      stTd.append(st);
      tr.append(
        codeTd,
        nameTd,
        el("td", "", o.category),
        el("td", "", o.section),
        el("td", "", String(o.count)),
        stTd,
      );
      tbody.append(tr);
    }
    table.append(tbody);
    const wrap = el("div", "lib-table-scroll");
    wrap.append(table);
    infoCol.append(el("h2", "lib-section-title", "Floor register"), wrap);
    viewCol.append(
      sideSummary(
        "Floor summary",
        [
          ["Floor", item.code],
          ["Setup", item.setup],
          ["Sections", item.sections.length],
          ["Objects", item.stats.total],
          [
            "3D Access",
            access.canView3d
              ? "Unlocked"
              : access.isFreeFloor
                ? "Free on login"
                : "Pass required",
          ],
        ],
        access.canView3d
          ? {
              label: `↑ ${item.buildingCode}`,
              href: `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
            }
          : { label: "Log in / Sign up", href: "/#signin" },
      ),
    );
    split.append(infoCol, viewCol);
    return split;
  }

  // Object Overview: merged About, Actions, Notes & Locations left; 3D right.
  const obj = item.object;
  const hasAbout = inlinePages.some((p) => p.title === "About");
  if (!hasAbout)
    infoCol.append(
      el(
        "p",
        "lib-summary-copy",
        obj.detail ||
          `${obj.title} (${obj.category}) registered in ${obj.section}.`,
      ),
    );
  if (inlinePages.length) {
    const stack = el("div", "lib-ov-folds");
    for (const page of inlinePages) {
      const det = el("details", "lib-ov-fold");
      if (page.title === "About" || (!hasAbout && page.title === "Actions"))
        det.open = true;
      det.append(el("summary", "lib-ov-fold-head", page.title));
      const body = el("div", "info-body lib-ov-fold-body");
      const nodes = page.draw();
      pageStops.push(...nodes.map((n) => n.stop).filter(Boolean));
      body.append(...nodes);
      det.append(body);
      stack.append(det);
    }
    infoCol.append(stack);
  }
  if (access.canView3d) {
    const stage = el("div", "lib-viewer-box");
    viewCol.append(stage);
    const models = item.floorDescriptor
      ? installations(item.object, item.floorDescriptor)
      : [];
    onSetViewer(
      mountObjectViewer(
        stage,
        {
          object: item.object,
          status: item.status.status,
          lane: item.status.lane,
          models,
          floorId: item.floorId ?? null,
        },
        { enforceAccess: false },
      ),
    );
  } else {
    const gate = el("div", "lib-gate-card is-compact is-side");
    const copy = el("div", "lib-gate-copy");
    if (access.accessReason === "login-required") {
      copy.append(
        el("h3", "", "3D locked · Log in required"),
        el(
          "p",
          "",
          "Log in for live 3D controls and inspection" +
            (access.isFreeFloor ? " (free on this floor)." : "."),
        ),
      );
      const a = el("a", "lib-btn", "Log in / Sign up");
      a.href = "/#signin";
      gate.append(copy, a);
    } else {
      copy.append(
        el("h3", "", "3D locked · Floor pass required"),
        el(
          "p",
          "",
          `Activate a pass including ${item.floorCode || "this floor"}.`,
        ),
      );
      const a = el("a", "lib-btn", "Get access pass");
      a.href = "/#passes";
      gate.append(copy, a);
    }
    viewCol.append(gate);
  }
  split.append(infoCol, viewCol);
  return split;
}
