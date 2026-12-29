// Object Library home dashboard & shared small DOM helpers extracted from
// src/library.js so each module stays well under 400 lines.
export function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function pctBar(done, total) {
  const bar = el("div", "lib-progress");
  const fill = el("i");
  fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
  bar.append(fill);
  return bar;
}

export function renderLibraryHome(indexData, renderCrumbs, main, infobox) {
  document.title = "Object Library — Works Tour";
  renderCrumbs([{ label: "Library", href: "/library" }]);
  infobox.hidden = true;
  const { totals, clusters, commons, processes = [] } = indexData;

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(el("span", "lib-kicker", "PUBLIC OBJECT & MATERIALS REGISTRY"));
  hero.append(
    top,
    el("h1", "", "Industrial Cluster Object Library"),
    el(
      "p",
      "",
      "Browse every cluster, campus, building, floor, machine, role and record. Log in with a floor pass for live 3D inspection.",
    ),
  );

  const stats = el("div", "lib-stats-row");
  for (const [val, label] of [
    [totals.sectorClusters ?? 1, "Cluster"],
    [totals.campuses ?? totals.clusters, "Campuses"],
    [totals.buildings, "Buildings"],
    [totals.floors, "Floors"],
    [totals.objects.toLocaleString("en"), "Object groups"],
    [totals.processes ?? processes.length, "Processes"],
    [totals.checked + totals.accepted, "Reviewed"],
  ]) {
    const box = el("div", "lib-stat");
    box.append(el("b", "", String(val)), el("span", "", label));
    stats.append(box);
  }

  const sectorGrid = el("div", "lib-grid");
  for (const sc of indexData.sectorClusters ?? [
    {
      slug: "textile-garment",
      code: "CL-01",
      title: "Textile & Garment",
      campusCount: clusters.length,
      buildingCount: totals.buildings,
      floorCount: totals.floors,
    },
  ]) {
    const card = el("a", "lib-card");
    card.href = `/library/cluster/${sc.slug}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", sc.code),
      el("span", "lib-status-tag", `Live · ${sc.campusCount} campuses`),
    );
    card.append(
      head,
      el("h3", "", sc.title),
      el(
        "p",
        "",
        `${sc.campusCount} campuses · ${sc.buildingCount} buildings · ${sc.floorCount} floors`,
      ),
    );
    sectorGrid.append(card);
  }

  const grid = el("div", "lib-grid");
  for (const c of clusters) {
    const card = el("a", "lib-card");
    card.href = `/library/campus/${c.slug}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", c.code),
      el(
        "span",
        "lib-status-tag",
        `${c.stats.accepted + c.stats.software}/${c.stats.total}`,
      ),
    );
    card.append(
      head,
      el("h3", "", c.title),
      el(
        "p",
        "",
        `${c.buildingCount} buildings · ${c.floorCount} floors · ${c.stats.total} objects`,
      ),
      pctBar(c.stats.accepted + c.stats.software, c.stats.total),
    );
    grid.append(card);
  }

  main.replaceChildren(
    hero,
    stats,
    el("h2", "lib-section-title", "Industrial Clusters"),
    sectorGrid,
    el("h2", "lib-section-title", "Campuses in CL-01 · Textile & Garment"),
    grid,
  );

  if (commons?.[0]?.objects?.length) {
    const cg = el("div", "lib-grid");
    for (const obj of commons[0].objects.slice(0, 12)) {
      const card = el("a", "lib-card");
      card.href = `/library/object/${encodeURIComponent(obj.id)}`;
      const head = el("div", "lib-card-head");
      head.append(
        el("span", "lib-code-tag", obj.category.toUpperCase()),
        el("span", "lib-status-tag", obj.status),
      );
      card.append(head, el("h3", "", obj.title), el("small", "", obj.section));
      cg.append(card);
    }
    main.append(el("h2", "lib-section-title", "Global Commons Standards"), cg);
  }
  if (processes.length) {
    const pg = el("div", "lib-grid");
    for (const process of processes.slice(0, 24)) {
      const card = el("a", "lib-card");
      card.href = `/library/process/${process.id}`;
      const head = el("div", "lib-card-head");
      head.append(el("span", "lib-code-tag", process.id));
      card.append(
        head,
        el("h3", "", process.title),
        el(
          "p",
          "",
          `${process.fromCode ?? process.from} → ${process.toCode ?? process.to} · ${process.type}`,
        ),
      );
      pg.append(card);
    }
    const heading = el("h2", "lib-section-title", "Process flows");
    heading.id = "processes";
    main.append(heading, pg);
  }
}
