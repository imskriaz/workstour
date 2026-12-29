// Structured article defaults, block renderer, commercial product refs,
// sample records, external citations and internal related links for /library.
import { objectKinds, basisText } from "../core/object-kinds.js";
import { recordPageFor, PRACTICE_MARK } from "../core/record-pages.js";
import { noteFor } from "../core/notes/index.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function defaultArticle(type, item, code = "") {
  if (type === "cluster")
    return [
      `# ${item.code} · ${item.title}`,
      item.description ||
        "Industry sector cluster grouping manufacturing campuses, buildings, floors and object registries.",
      "",
      "## Scope & Documentation",
      `${item.campusCount} campuses, ${item.buildingCount} buildings, ${item.floorCount} floors and ${item.objectCount.toLocaleString("en")} object groups.`,
      "",
      "## Campuses in Process Order",
      ...(item.campuses ?? [])
        .slice(0, 14)
        .map((c) => `- ${c.code} · ${c.title} (${c.floorCount} floors)`),
      "",
      "## Materials, Samples & Standards",
      "Document fibres, yarns, fabrics, dyes, trims, utilities, handling equipment, commercial supplier references and compliance records across this cluster.",
    ].join("\n");
  if (type === "campus")
    return [
      `# ${item.code} · ${item.title}`,
      `Campus inside CL-01 Textile & Garment covering ${item.buildingCount} buildings, ${item.floorCount} floors and ${item.stats.total} object groups.`,
      "",
      "## Buildings",
      ...(item.buildings ?? [])
        .slice(0, 16)
        .map(
          (b) =>
            `- ${b.code} · ${b.name} (${b.floorCount} ${b.floorCount === 1 ? "floor" : "floors"})`,
        ),
      "",
      "## Inputs, Outputs & Documentation",
      "Add real-world raw materials, process SOPs, commercial machinery lists, sample workflows and external references.",
    ].join("\n");
  if (type === "building")
    return [
      `# ${item.code} · ${item.name}`,
      `${item.clusterCode} ${item.clusterTitle} · ${item.floors.length} floors · ${item.stats.total} object groups.`,
      "",
      "## Floors",
      ...(item.floors ?? []).map(
        (f) =>
          `- ${f.code} · ${f.title} (${f.setup} · ${f.stats.total} objects)`,
      ),
      "",
      "## Structure & Materials Handling",
      "Document building envelope, utility risers, lifts, stairs, fire escapes, reference drawings and supplier specs.",
    ].join("\n");
  if (type === "floor")
    return [
      `# ${item.code} · ${item.title}`,
      `${item.clusterCode} ${item.clusterTitle} · ${item.buildingCode} ${item.buildingName} · ${item.setup}.`,
      "",
      "## Process Sections",
      ...(item.sections ?? []).map((s) => `- ${s}`),
      "",
      "## Materials, Samples & References",
      `${item.stats.total} object groups (${item.stats.software} software checked, ${item.stats.accepted} accepted). Add SOPs, line layouts, commercial equipment references and sample tracking docs.`,
    ].join("\n");
  const o = item.object;
  return [
    `# ${o.title}`,
    o.detail ||
      `${o.title} (${o.category}) registered in ${o.section} on ${item.location}.`,
    "",
    "## Technical & Material Specification",
    `- Code: ${o.objectCode || code || "Pending"}`,
    `- Category: ${o.category}`,
    `- Registered quantity: ${o.count} (${o.basis})`,
    `- Section: ${o.section}`,
    `- Location: ${item.location}`,
    ...(o.review?.software ? ["", "## Software Check", o.review.software] : []),
    ...(o.acceptance?.finding
      ? ["", "## Factory Comparison", o.acceptance.finding]
      : []),
  ].join("\n");
}

export function renderArticleBlocks(host, text) {
  host.replaceChildren();
  const lines = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  let listEl = null;
  const flush = () => {
    if (listEl) {
      host.append(listEl);
      listEl = null;
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("## ")) {
      flush();
      host.append(el("h3", "lib-mat-h2", line.slice(3)));
    } else if (line.startsWith("# ")) {
      flush();
      host.append(el("h2", "lib-mat-h1", line.slice(2)));
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!listEl) listEl = el("ul", "lib-mat-list");
      listEl.append(el("li", "", line.slice(2)));
    } else {
      flush();
      host.append(el("p", "lib-mat-p", line));
    }
  }
  flush();
}

function extLink(href, label) {
  const a = el("a", "lib-ref-link", label || href);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

export function buildDossier(type, item) {
  const box = el("div", "lib-dossier");
  const addCard = (title, bodyNodes) => {
    if (!bodyNodes.length) return;
    const card = el("section", "lib-dossier-card");
    card.append(el("h3", "lib-mat-h2", title), ...bodyNodes);
    box.append(card);
  };

  const rel = [];
  if (type !== "cluster")
    rel.push(
      Object.assign(el("a", "lib-ref-link", "CL-01 · Textile & Garment"), {
        href: "/library/cluster/textile-garment",
      }),
    );
  if (item.clusterSlug && item.clusterSlug !== "commons" && type !== "campus")
    rel.push(
      Object.assign(
        el("a", "lib-ref-link", `${item.clusterCode} · ${item.clusterTitle}`),
        { href: `/library/campus/${item.clusterSlug}` },
      ),
    );
  if (item.buildingCode && type !== "building")
    rel.push(
      Object.assign(
        el("a", "lib-ref-link", `${item.buildingCode} · ${item.buildingName}`),
        {
          href: `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
        },
      ),
    );
  if (type === "object" && item.floorCode)
    rel.push(
      Object.assign(el("a", "lib-ref-link", `Floor ${item.floorCode}`), {
        href: `/library/floor/${item.floorCode}`,
      }),
    );
  if (type === "object")
    for (const loc of (item.otherLocations ?? []).slice(0, 8))
      rel.push(
        Object.assign(
          el(
            "a",
            "lib-ref-link",
            `${loc.clusterCode} · ${loc.floorCode} (${loc.count})`,
          ),
          { href: `/library/object/${encodeURIComponent(loc.id)}` },
        ),
      );
  if (rel.length) {
    const ul = el("ul", "lib-ref-list");
    for (const a of rel) {
      const li = el("li");
      li.append(a);
      ul.append(li);
    }
    addCard("Related links", [ul]);
  }

  if (type !== "object") return box;
  const obj = item.object;
  const kinds = objectKinds
    .all()
    .filter(
      (k) => k.category === obj.category && k.registeredAs.includes(obj.title),
    );

  const products = kinds.map((k) => {
    const row = el("div", "lib-ref-item");
    const label =
      typeof k.basis === "object" && k.basis?.model
        ? k.basis.model
        : `${k.name} (design envelope)`;
    row.append(
      el("strong", "", label),
      el("span", "lib-muted", ` ${k.size.join(" × ")} m · ${k.use}`),
    );
    return row;
  });
  addCard(
    "Commercial products & models",
    products.length
      ? products
      : [
          el(
            "p",
            "lib-muted lib-mat-p",
            "No commercial model linked yet. Signed-in contributors can add model/manual specs in the editor above.",
          ),
        ],
  );

  const samples = [];
  for (const k of kinds) {
    const page = recordPageFor(k.id);
    if (!page) continue;
    const itemEl = el("div", "lib-ref-item");
    itemEl.append(
      el("strong", "", `${PRACTICE_MARK}: ${page.heading}`),
      el("p", "lib-mat-p", page.lines.join(" · ")),
    );
    samples.push(itemEl);
  }
  if (samples.length) addCard("Samples & practice records", samples);

  const extLinks = [];
  const seenUrl = new Set();
  const pushRef = (url, text, noteText) => {
    const li = el("li");
    if (url && /^https?:\/\//i.test(url)) {
      if (seenUrl.has(url)) return;
      seenUrl.add(url);
      li.append(extLink(url, text || url));
      if (noteText) li.append(el("span", "lib-muted", ` — ${noteText}`));
    } else if (text) li.append(el("span", "", text));
    if (li.childNodes.length) extLinks.push(li);
  };
  for (const k of kinds) {
    if (k.basis?.citation)
      pushRef(k.basis.citation, k.basis.model || k.name, basisText(k));
  }
  const note = noteFor(obj.title);
  for (const src of note?.sources ?? []) {
    if (typeof src === "string") pushRef("", src);
    else pushRef(src.url || src.href, src.title || src.name, src.note);
  }
  if (obj.review?.evidence)
    pushRef(
      obj.review.evidence.startsWith("http") ? obj.review.evidence : "",
      obj.review.evidence,
      "Software evidence",
    );
  if (obj.acceptance?.source)
    pushRef(
      obj.acceptance.source.startsWith("http") ? obj.acceptance.source : "",
      obj.acceptance.source,
      "Acceptance reference",
    );
  const refUl = el("ul", "lib-ref-list");
  refUl.append(...extLinks);
  addCard(
    "Docs, external links & references",
    extLinks.length
      ? [refUl]
      : [
          el(
            "p",
            "lib-muted lib-mat-p",
            "No external citations registered yet.",
          ),
        ],
  );
  return box;
}
