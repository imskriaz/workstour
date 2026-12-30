// Structured article defaults, block renderer, commercial product refs,
// sample records, external citations and merged academic/content dossier for /library.
import { objectKinds, basisText } from "../core/object-kinds.js";
import { recordPageFor, PRACTICE_MARK } from "../core/record-pages.js";
import { noteFor } from "../core/notes/index.js";
import { cleanMasterText } from "../core/teaching-map.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

const fmtRefLine = (ref) =>
  typeof ref === "string"
    ? ref
    : ref?.title && ref?.url
      ? `${ref.title} — ${ref.url}`
      : ref?.title || ref?.url || "";

function extLink(href, label) {
  const a = el("a", "lib-ref-link", label || href);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function appendRefList(listEl, refs = []) {
  for (const ref of refs) {
    const li = el("li");
    if (typeof ref === "object" && ref?.url && /^https?:\/\//i.test(ref.url))
      li.append(extLink(ref.url, ref.title || ref.url));
    else if (typeof ref === "string" && /^https?:\/\//i.test(ref))
      li.append(extLink(ref, ref));
    else li.append(document.createTextNode(fmtRefLine(ref)));
    listEl.append(li);
  }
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
    ].join("\n");
  if (type === "curriculum")
    return [
      `# ${item.code || `M${item.id}`} · ${item.title}`,
      `Role track: ${item.roleTrack}. ${item.chapterCount ?? 0} source chapters, ${item.lessons?.length ?? 0} linked lessons and ${item.formulas?.length ?? 0} formulas.`,
      "",
      ...(item.assignment ? ["## Assignment", item.assignment, ""] : []),
      "## Topic Groups",
      ...(item.topics ?? []).map((t) => `- ${t.id} · ${t.title}`),
      ...(item.submodules?.length
        ? [
            "",
            "## LMS Source Chapters",
            ...item.submodules.map(
              (s) =>
                `- ${s.id} · ${s.title}${s.lessons ? ` — ${cleanMasterText(s.lessons)}` : ""}`,
            ),
          ]
        : []),
    ].join("\n");
  if (type === "formula")
    return [
      `# ${item.code} · ${item.name}`,
      `Expression: ${item.expression}`,
      `Units: ${item.units || "—"}`,
      ...(item.example ? [`Example: ${item.example}`] : []),
      "",
      "## Linked Curriculum & Lessons",
      ...(item.modules ?? []).map((m) => `- ${m.code} · ${m.title}`),
      ...(item.lessons ?? []).map((l) => `- ${l.code} · ${l.title}`),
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
    ].join("\n");
  if (type === "process")
    return [
      `# ${item.shortId ?? item.id} · ${item.title}`,
      item.description ||
        `${item.type} flow connecting floor ${item.from} to floor ${item.to}.`,
      "",
      ...(item.content?.lesson ? [item.content.lesson, ""] : []),
      "## Route & Academic Scope",
      `- Kind: ${item.type}`,
      `- From floor: ${item.fromFloor ? `${item.fromFloor.code} · ${item.fromFloor.title}` : item.from}`,
      `- To floor: ${item.toFloor ? `${item.toFloor.code} · ${item.toFloor.title}` : item.to}`,
      `- Inputs: ${item.content?.inputs ?? "Registered input state"}`,
      `- Outputs: ${item.content?.outputs ?? "Registered output state"}`,
      "",
      "## Sequence",
      ...(item.content?.steps ?? []).map((step) => `- ${step}`),
      "",
      "## Checks",
      `- ${item.content?.checks?.join(" · ") ?? "identity · quantity · release"}`,
      ...(item.content?.references?.length
        ? [
            "",
            "## References",
            ...item.content.references.map((r) => `- ${fmtRefLine(r)}`),
          ]
        : []),
    ].join("\n");
  if (type === "lesson")
    return [
      `# ${item.code ?? item.id} · ${item.title}`,
      item.lesson || "Registered academic lesson.",
      "",
      "## Scope",
      `- Category: ${item.category || "Academic"}`,
      `- Inputs: ${item.inputs || "—"}`,
      `- Outputs: ${item.outputs || "—"}`,
      `- Checks: ${(item.checks ?? []).join(" · ") || "—"}`,
      "",
      "## Steps",
      ...(item.steps ?? []).map((step) => `- ${step}`),
      ...(item.formulas?.length
        ? [
            "",
            "## Formulas",
            ...item.formulas.map(
              (f) => `- ${f.name}: ${f.expression} (${f.units})`,
            ),
          ]
        : []),
      ...(item.references?.length
        ? [
            "",
            "## References",
            ...item.references.map((r) => `- ${fmtRefLine(r)}`),
          ]
        : []),
    ].join("\n");
  if (type === "floor")
    return [
      `# ${item.code} · ${item.title}`,
      `${item.clusterCode} ${item.clusterTitle} · ${item.buildingCode} ${item.buildingName} · ${item.setup}.`,
      "",
      "## Process Sections",
      ...(item.sections ?? []).map((s) => `- ${s}`),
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

export function buildDossier(type, item) {
  const box = el("div", "lib-dossier");
  const addCard = (title, bodyNodes) => {
    if (!bodyNodes.length) return;
    const card = el("section", "lib-dossier-card");
    card.append(el("h3", "lib-mat-h2", title), ...bodyNodes);
    box.append(card);
  };

  if (type === "process") {
    const content = item.content;
    if (content?.lesson)
      addCard("Academic guide & context", [
        el("p", "lib-mat-p", content.lesson),
      ]);
    if (item.academicLessons?.length) {
      const chips = el("div", "lib-proc-chips");
      for (const l of item.academicLessons) {
        const a = el("a", "lib-proc-chip");
        a.href = `/library/lesson/${encodeURIComponent(l.id)}`;
        a.append(
          el("span", "lib-code-tag is-lesson", l.code ?? l.id),
          el("span", "lib-proc-chip-name", l.title),
        );
        chips.append(a);
      }
      addCard("Linked academic lessons", [chips]);
    }
    if (item.formulas?.length) {
      const list = el("ul", "lib-mat-list");
      for (const f of item.formulas) {
        const li = el("li");
        const a = el("a", "lib-ref-link", `${f.code} · ${f.name}`);
        a.href = `/library/formula/${encodeURIComponent(f.id)}`;
        li.append(a, el("code", "", ` — ${f.expression} (${f.units})`));
        list.append(li);
      }
      addCard("Formula references", [list]);
    }
    if (content?.steps?.length) {
      const list = el("ol", "lib-mat-list");
      content.steps.forEach((step) => list.append(el("li", "", step)));
      addCard("Working sequence", [list]);
    }
    if (content?.checks?.length) {
      const list = el("ul", "lib-mat-list");
      content.checks.forEach((c) => list.append(el("li", "", c)));
      addCard("Checks & release controls", [list]);
    }
    if (content?.references?.length) {
      const list = el("ul", "lib-ref-list");
      appendRefList(list, content.references);
      addCard("Academic & standards references", [list]);
    }
    return box;
  }

  if (type === "lesson") {
    if (item.steps?.length) {
      const list = el("ol", "lib-mat-list");
      item.steps.forEach((s) => list.append(el("li", "", s)));
      addCard("Steps", [list]);
    }
    if (item.checks?.length) {
      const list = el("ul", "lib-mat-list");
      item.checks.forEach((c) => list.append(el("li", "", c)));
      addCard("Checks", [list]);
    }
    if (item.formulas?.length) {
      const list = el("ul", "lib-mat-list");
      for (const f of item.formulas) {
        const li = el("li");
        if (f.id) {
          const a = el("a", "lib-ref-link", `${f.code ?? "F"} · ${f.name}`);
          a.href = `/library/formula/${encodeURIComponent(f.id)}`;
          li.append(a, el("code", "", ` — ${f.expression} (${f.units})`));
        } else {
          li.append(
            el("strong", "", `${f.name}: `),
            el("code", "", `${f.expression} (${f.units})`),
          );
        }
        if (f.example) li.append(el("span", "lib-muted", ` · ${f.example}`));
        list.append(li);
      }
      addCard("Formula references", [list]);
    }
    if (item.references?.length) {
      const list = el("ul", "lib-ref-list");
      appendRefList(list, item.references);
      addCard("Sources & references", [list]);
    }
    return box;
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
            "No commercial model linked yet. Signed-in contributors can add specs above.",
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
