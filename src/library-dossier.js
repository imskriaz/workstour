import { meterSubject } from "./meter-subjects.js";
import { variantModels } from "./status-installations.js";
import { extSupplierIconLink } from "./library-product.js";
// Structured article defaults, block renderer, commercial product refs,
// sample records, external citations and merged academic/content dossier for /library.
import { objectKinds, basisText } from "../core/object-kinds.js";
import { recordPageFor, PRACTICE_MARK } from "../core/record-pages.js";
import { noteFor } from "../core/notes/index.js";
import { cleanMasterText } from "../core/teaching-map.js";
import { makeFramedImage } from "./share-bar.js";
import { makeRefNode } from "./library-doc.js";

const headingSlug = (txt) =>
  String(txt || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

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
      ...(item.content?.lesson
        ? [`:::callout info Academic guide`, item.content.lesson, `:::`, ""]
        : []),
      ":::kpis",
      `${item.type} | Flow kind`,
      `${item.fromFloor?.code ?? `F${item.from}`} | Origin floor`,
      `${item.toFloor?.code ?? `F${item.to}`} | Destination floor`,
      `${item.content?.checks?.length ?? 3} | Release checks`,
      ":::",
      "",
      `- **Inputs:** ${item.content?.inputs ?? "Registered input state"}`,
      `- **Outputs:** ${item.content?.outputs ?? "Registered output state"}`,
      ...(item.content?.steps?.length
        ? ["", "## Working sequence", ":::steps", ...item.content.steps, ":::"]
        : []),
      ...(item.content?.checks?.length
        ? [
            "",
            "## Checks & release controls",
            ...item.content.checks.map((c) => `- [ ] ${c}`),
          ]
        : []),
      ...(item.content?.references?.length
        ? [
            "",
            "## References",
            ...item.content.references.map((r) =>
              typeof r === "object" && r?.url
                ? `- [${r.title || r.url}](${r.url})`
                : `- ${fmtRefLine(r)}`,
            ),
          ]
        : []),
    ].join("\n");
  if (type === "lesson")
    return [
      `# ${item.code ?? item.id} · ${item.title}`,
      item.lesson || "Registered academic lesson.",
      "",
      ":::kpis",
      `${item.category || "Academic"} | Category`,
      `${item.steps?.length ?? 0} | Steps`,
      `${item.checks?.length ?? 0} | Checks`,
      `${item.formulas?.length ?? 0} | Formulas`,
      ":::",
      "",
      `- **Inputs:** ${item.inputs || "—"}`,
      `- **Outputs:** ${item.outputs || "—"}`,
      ...(item.steps?.length
        ? ["", "## Steps", ":::steps", ...item.steps, ":::"]
        : []),
      ...(item.checks?.length
        ? ["", "## Checks", ...item.checks.map((c) => `- [ ] ${c}`)]
        : []),
      ...(item.formulas?.length
        ? [
            "",
            "## Formulas",
            ...item.formulas.map(
              (f) =>
                `:::formula ${f.name} | ${f.expression} | ${f.units || ""}`,
            ),
          ]
        : []),
      ...(item.references?.length
        ? [
            "",
            "## Sources & references",
            ...item.references.map((r) =>
              typeof r === "object" && r?.url
                ? `- [${r.title || r.url}](${r.url})`
                : `- ${fmtRefLine(r)}`,
            ),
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

const WIKI_TYPES = new Set([
  "cluster",
  "campus",
  "building",
  "floor",
  "object",
  "process",
  "lesson",
  "curriculum",
  "formula",
]);

function safeWikiHref(raw) {
  const s = String(raw ?? "").trim();
  if (/^https?:\/\//i.test(s) || /^\/(?!\/)/.test(s)) return s;
  return "";
}

function appendInline(parent, text) {
  const re =
    /(\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|~~([^~]+)~~|==([^=]+)==|`([^`]+)`|\*([^*]+)\*)/g;
  let last = 0;
  for (const m of String(text ?? "").matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last)
      parent.append(document.createTextNode(text.slice(last, idx)));
    if (m[2]) {
      const target = m[2].trim();
      const label = (m[3] || target).trim();
      const colon = target.indexOf(":");
      let href = `/library?q=${encodeURIComponent(target)}`;
      if (colon > 0) {
        const kind = target.slice(0, colon).trim().toLowerCase();
        const id = target.slice(colon + 1).trim();
        if (kind === "badge") {
          const tone = ["good", "warn", "bad", "info"].includes(
            label.toLowerCase(),
          )
            ? ` is-${label.toLowerCase()}`
            : "";
          parent.append(el("span", `lib-wiki-badge${tone}`, id));
          last = idx + m[0].length;
          continue;
        }
        if (kind === "user" && id) {
          const a = el(
            "a",
            "lib-wiki-link",
            label === target ? `@${id}` : label,
          );
          a.href = `/people/${encodeURIComponent(id.toLowerCase())}`;
          parent.append(a);
          last = idx + m[0].length;
          continue;
        }
        if (WIKI_TYPES.has(kind) && id)
          href = `/library/${kind}/${encodeURIComponent(id)}`;
      }
      const a = el("a", "lib-wiki-link", label);
      a.href = href;
      parent.append(a);
    } else if (m[4] && m[5]) {
      const href = safeWikiHref(m[5]);
      if (href) {
        const a = /^https?:\/\//i.test(href)
          ? extLink(href, m[4])
          : Object.assign(el("a", "lib-wiki-link", m[4]), { href });
        parent.append(a);
      } else {
        parent.append(document.createTextNode(m[0]));
      }
    } else if (m[6]) parent.append(el("strong", "", m[6]));
    else if (m[7]) parent.append(el("del", "", m[7]));
    else if (m[8]) parent.append(el("mark", "lib-mat-mark", m[8]));
    else if (m[9]) parent.append(el("code", "lib-mat-code", m[9]));
    else if (m[10]) parent.append(el("em", "", m[10]));
    last = idx + m[0].length;
  }
  if (last < String(text ?? "").length)
    parent.append(document.createTextNode(text.slice(last)));
}

function splitCells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

export function renderArticleBlocks(host, text) {
  host.replaceChildren();
  const lines = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  let listEl = null;
  let listTag = "";
  let quoteEl = null;
  const flushList = () => {
    if (listEl) {
      host.append(listEl);
      listEl = null;
      listTag = "";
    }
  };
  const flushQuote = () => {
    if (quoteEl) {
      host.append(quoteEl);
      quoteEl = null;
    }
  };
  const flushAll = () => {
    flushList();
    flushQuote();
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (line.startsWith(":::formula ")) {
      flushAll();
      const parts = line
        .slice(":::formula ".length)
        .split("|")
        .map((s) => s.trim());
      const card = el("div", "lib-wiki-formula");
      card.append(
        el("strong", "", parts[0] || "Formula"),
        el("code", "", parts[1] || ""),
      );
      if (parts[2]) card.append(el("small", "lib-muted", parts[2]));
      host.append(card);
      continue;
    }
    if (line.startsWith(":::image ")) {
      flushAll();
      const [srcRaw, cap = ""] = line
        .slice(":::image ".length)
        .split("|")
        .map((s) => s.trim());
      const safe =
        safeWikiHref(srcRaw) ||
        (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(srcRaw)
          ? srcRaw
          : "");
      if (safe) host.append(makeFramedImage(safe, cap));
      continue;
    }
    if (line.startsWith(":::")) {
      flushAll();
      const spec = line.slice(3).trim();
      const kind = spec.split(/\s+/)[0].toLowerCase();
      const rest = spec.slice(kind.length).trim();
      const buf = [];
      for (i += 1; i < lines.length && lines[i].trim() !== ":::"; i++)
        buf.push(lines[i]);
      if (kind === "callout") {
        const [toneRaw, ...titleParts] = rest.split(/\s+/);
        const tone = ["info", "warn", "tip", "danger"].includes(toneRaw)
          ? toneRaw
          : "info";
        const title = ["info", "warn", "tip", "danger"].includes(toneRaw)
          ? titleParts.join(" ")
          : rest;
        const box = el("aside", `lib-callout is-${tone}`);
        if (title) box.append(el("strong", "lib-callout-title", title));
        const body = el("div");
        renderArticleBlocks(body, buf.join("\n"));
        box.append(body);
        host.append(box);
      } else if (kind === "kpis" || kind === "kpi") {
        const grid = el("div", "lib-wiki-kpis");
        for (const row of buf) {
          const t = row.trim();
          if (!t) continue;
          const [val, lbl = ""] = t.split("|").map((s) => s.trim());
          const cell = el("div", "lib-wiki-kpi");
          cell.append(el("b", "", val), el("span", "", lbl));
          grid.append(cell);
        }
        host.append(grid);
      } else if (kind === "steps") {
        const ol = el("ol", "lib-wiki-steps");
        for (const row of buf) {
          const t = row.trim().replace(/^([-*]|\d+\.)\s+/, "");
          if (!t) continue;
          const li = el("li");
          const span = el("span");
          appendInline(span, t);
          li.append(span);
          ol.append(li);
        }
        host.append(ol);
      } else if (kind === "details") {
        const det = el("details", "lib-wiki-details");
        det.append(el("summary", "", rest || "Details"));
        const body = el("div", "lib-wiki-details-body");
        renderArticleBlocks(body, buf.join("\n"));
        det.append(body);
        host.append(det);
      } else if (kind === "tabs") {
        const panes = [];
        let cur = null;
        for (const row of buf) {
          const m = row.trim().match(/^===\s+(.+)$/);
          if (m) {
            cur = { label: m[1].trim(), lines: [] };
            panes.push(cur);
          } else if (cur) cur.lines.push(row);
        }
        if (panes.length) {
          const wrap = el("div", "lib-wiki-tabs");
          const bar = el("div", "lib-wiki-tab-bar");
          bar.setAttribute("role", "tablist");
          const panel = el("div", "lib-wiki-tab-panel");
          const btns = panes.map((p, idx) => {
            const b = el("button", "lib-wiki-tab-btn", p.label);
            b.type = "button";
            b.setAttribute("role", "tab");
            b.onclick = () => {
              btns.forEach((btn, j) =>
                btn.setAttribute("aria-selected", String(j === idx)),
              );
              renderArticleBlocks(panel, p.lines.join("\n"));
            };
            bar.append(b);
            return b;
          });
          btns[0].setAttribute("aria-selected", "true");
          btns
            .slice(1)
            .forEach((b) => b.setAttribute("aria-selected", "false"));
          renderArticleBlocks(panel, panes[0].lines.join("\n"));
          wrap.append(bar, panel);
          host.append(wrap);
        }
      } else if (buf.length) {
        const body = el("div");
        renderArticleBlocks(body, buf.join("\n"));
        host.append(body);
      }
      continue;
    }
    if (line.startsWith("```")) {
      flushAll();
      const buf = [];
      for (i += 1; i < lines.length && !lines[i].trim().startsWith("```"); i++)
        buf.push(lines[i]);
      const pre = el("pre", "lib-mat-pre");
      pre.append(el("code", "", buf.join("\n")));
      host.append(pre);
      continue;
    }
    if (!line) {
      flushAll();
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushAll();
      host.append(el("hr", "lib-mat-hr"));
      continue;
    }
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(lines[i + 1].trim())
    ) {
      flushAll();
      const headers = splitCells(line);
      const wrap = el("div", "lib-mat-table-wrap");
      const table = el("table", "lib-mat-table");
      const thead = el("thead");
      const htr = el("tr");
      for (const h of headers) {
        const th = el("th");
        appendInline(th, h);
        htr.append(th);
      }
      thead.append(htr);
      const tbody = el("tbody");
      for (i += 2; i < lines.length && lines[i].trim().includes("|"); i++) {
        const tr = el("tr");
        const cells = splitCells(lines[i]);
        for (let c = 0; c < headers.length; c++) {
          const td = el("td");
          appendInline(td, cells[c] ?? "");
          tr.append(td);
        }
        tbody.append(tr);
      }
      i -= 1;
      table.append(thead, tbody);
      wrap.append(table);
      host.append(wrap);
      continue;
    }
    if (line.startsWith("### ")) {
      flushAll();
      const h = el("h4", "lib-mat-h3");
      const raw = line.slice(4);
      h.id = headingSlug(raw);
      appendInline(h, raw);
      host.append(h);
    } else if (line.startsWith("## ")) {
      flushAll();
      const h = el("h3", "lib-mat-h2");
      const raw = line.slice(3);
      h.id = headingSlug(raw);
      appendInline(h, raw);
      host.append(h);
    } else if (line.startsWith("# ")) {
      flushAll();
      const h = el("h2", "lib-mat-h1");
      const raw = line.slice(2);
      h.id = headingSlug(raw);
      appendInline(h, raw);
      host.append(h);
    } else if (line.startsWith("> ")) {
      flushList();
      if (!quoteEl) quoteEl = el("blockquote", "lib-mat-quote");
      const p = el("p");
      appendInline(p, line.slice(2));
      quoteEl.append(p);
    } else if (/^[-*]\s+\[([ xX])\]\s+/.test(line)) {
      flushQuote();
      if (!listEl || listTag !== "checklist") {
        flushList();
        listEl = el("ul", "lib-wiki-checklist");
        listTag = "checklist";
      }
      const done = /^[-*]\s+\[[xX]\]/.test(line);
      const li = el("li", done ? "is-done" : "");
      const span = el("span");
      appendInline(span, line.replace(/^[-*]\s+\[[ xX]\]\s+/, ""));
      li.append(span);
      listEl.append(li);
    } else if (/^[-*]\s+/.test(line)) {
      flushQuote();
      if (!listEl || listTag !== "ul") {
        flushList();
        listEl = el("ul", "lib-mat-list");
        listTag = "ul";
      }
      const li = el("li");
      appendInline(li, line.replace(/^[-*]\s+/, ""));
      listEl.append(li);
    } else if (/^\d+\.\s+/.test(line)) {
      flushQuote();
      if (!listEl || listTag !== "ol") {
        flushList();
        listEl = el("ol", "lib-mat-list");
        listTag = "ol";
      }
      const li = el("li");
      appendInline(li, line.replace(/^\d+\.\s+/, ""));
      listEl.append(li);
    } else {
      flushAll();
      const p = el("p", "lib-mat-p");
      appendInline(p, line);
      host.append(p);
    }
  }
  flushAll();
}

export function buildDossier(type, item) {
  const box = el("div", "lib-dossier");
  const addCard = (title, bodyNodes) => {
    if (!bodyNodes.length) return;
    const card = el("section", "lib-dossier-card");
    card.append(el("h3", "lib-mat-h2", title), ...bodyNodes);
    box.append(card);
    return card;
  };

  if (type === "process") {
    // Guide, sequence, checks and references already live inside the editable
    // wiki article above; keep only structured cross-links here (no duplicates).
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
    return box;
  }

  if (type === "lesson") {
    // Steps, checks, formulas and citations are authored directly inside the
    // editable wiki article above — show only cross-links here to avoid duplication.
    const chips = el("div", "lib-proc-chips");
    for (const fl of item.linkedFloors ?? []) {
      const a = el("a", "lib-proc-chip");
      a.href = `/library/floor/${encodeURIComponent(fl.code)}`;
      a.append(
        el("span", "lib-code-tag is-floor", fl.code),
        el("span", "lib-proc-chip-name", fl.title),
      );
      chips.append(a);
    }
    for (const pr of item.processes ?? []) {
      const a = el("a", "lib-proc-chip");
      a.href = `/library/process/${encodeURIComponent(pr.id)}`;
      a.append(
        el("span", "lib-code-tag is-process", pr.shortId ?? pr.id),
        el("span", "lib-proc-chip-name", pr.title),
      );
      chips.append(a);
    }
    if (chips.childElementCount) addCard("Linked floors & processes", [chips]);
    return box;
  }

  if (type !== "object") return box;
  const obj = item.object;
  const kinds = objectKinds
    .all()
    .filter(
      (k) => k.category === obj.category && k.registeredAs.includes(obj.title),
    );
  const renderable = new Set(variantModels(obj).map((model) => model.modelId));
  const productItems = (obj.variants ?? []).map((variant) => {
    const li = el("li", "lib-product-row");
    const link = el("a", "lib-ref-link", variant.name);
    link.href = `/product/${encodeURIComponent(variant.id)}`;
    link.title = variant.note || `${variant.name} (${variant.id})`;
    const meta = el("span", "lib-product-row-meta");
    const match = el(
      "span",
      `lib-product-match${variant.match === "closest" ? " is-closest" : ""}`,
      variant.match === "closest" ? "Closest match" : "Alternative",
    );
    meta.append(match);
    if (variant.url)
      meta.append(
        extSupplierIconLink(variant.url, variant.source, variant.name),
      );
    if (renderable.has(variant.id)) {
      const view = el("a", "lib-ref-link", "3D");
      view.href = `/library/object/${encodeURIComponent(obj.id)}?model=${encodeURIComponent(variant.id)}`;
      view.setAttribute("aria-label", "View 3D reference for " + variant.name);
      meta.append(view);
    }
    li.append(link, meta);
    return li;
  });
  for (const k of kinds) {
    const li = el("li", "lib-product-row");
    const label =
      typeof k.basis === "object" && k.basis?.model
        ? k.basis.model
        : `${k.name} (design envelope)`;
    li.append(
      el("span", "lib-product-env", label),
      el("span", "lib-muted lib-product-row-meta", `${k.size.join(" × ")} m`),
    );
    productItems.push(li);
  }
  const prodUl = el("ul", "lib-ref-list");
  prodUl.append(...productItems);
  const productCard = addCard(
    "Products & models",
    productItems.length
      ? [prodUl]
      : [el("p", "lib-muted lib-mat-p", "No product or model is linked yet.")],
  );
  productCard.id = "products-models";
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
  const seenKey = new Set();
  const pushRef = (url, text, noteText) => {
    const node = makeRefNode(url, text, noteText);
    if (!node) return;
    const key = node.getAttribute?.("href") || node.textContent;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    const li = el("li");
    li.append(node);
    extLinks.push(li);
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
  const reference = obj.review?.reference ?? meterSubject(obj);
  if (reference) {
    const { name, url, scope } = reference;
    pushRef(url, name, scope);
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
