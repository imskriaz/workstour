import { modelIndex } from "./status-installations.js";
import { mountObjectViewer } from "./status-viewer.js";
import { el, pendingView } from "./library-home.js";
import { tiles } from "./info-blocks.js";
import { inventoryLinks } from "./library-inventory-article.js";

// What a closed section holds, in a few words: its groups, or its entries.
function foldHint(body) {
  for (const parts of [
    ".lib-dir-subhead",
    ".lib-directory-link > span:first-child",
    "li",
    "summary, dt",
    "p",
  ]) {
    const found = [...body.querySelectorAll(parts)].slice(0, 6);
    if (found.length)
      return found
        .map((node) =>
          [...node.childNodes].map((part) => part.textContent).join(" "),
        )
        .join(" · ");
  }
  return "";
}

function directoryGroup({ heading, kind, entries }, showHeading) {
  const group = el("div", "lib-dir-group");
  if (showHeading) {
    const subhead = el("h3", "lib-dir-subhead");
    subhead.append(
      el("span", "", heading),
      el("span", "lib-directory-count", String(entries.length)),
    );
    group.append(subhead);
  }
  const grid = el("div", "lib-dir-grid");
  for (const entry of entries) {
    const link = el("a", "lib-directory-link");
    link.href = "/library/" + kind + "/" + encodeURIComponent(entry.id);
    link.append(el("span", "", entry.label));
    if (entry.note) link.append(el("span", "lib-muted", entry.note));
    grid.append(link);
  }
  group.append(grid);
  return group;
}

export function drawObjectOverview({
  item,
  models,
  modelKey,
  access,
  inlinePages,
  pageStops,
  onSetViewer,
  split,
  infoCol,
  viewCol,
}) {
  const obj = item.object;
  const aboutPage = inlinePages.find((p) => p.title === "About");
  const actionsPage = inlinePages.find((p) => p.title === "Actions");
  const notesPage = inlinePages.find((p) => p.title === "Notes");
  const locationsPage = inlinePages.find((p) => p.title === "Locations");
  const otherInline = inlinePages.filter(
    (p) => !["About", "Actions", "Notes", "Locations"].includes(p.title),
  );
  const directoryGroups = inventoryLinks(item);
  const sectionGroups = directoryGroups.filter((g) => g.kind === "object");
  const linkGroups = directoryGroups.filter((g) => g.kind !== "object");
  const foldBlock = el(
    "div",
    `lib-ov-folds lib-fold-block${directoryGroups.length || locationsPage ? " lib-section-directory" : ""}`,
  );
  const drawPage = (page) => {
    const nodes = page.draw();
    pageStops.push(...nodes.map((n) => n?.stop).filter(Boolean));
    return nodes;
  };
  // One row for one section. A section with nothing in it is left out.
  const addFold = (title, nodes, { open = false, count = null } = {}) => {
    const body = el("div", "info-body lib-ov-fold-body");
    body.append(...nodes.filter(Boolean));
    if (!body.textContent.trim() && !body.querySelector("img, canvas, input"))
      return;
    const det = el("details", "lib-ov-fold");
    det.open = open;
    const summary = el("summary", "lib-ov-fold-head", title);
    const hint = el("span", "lib-fold-hint", foldHint(body));
    hint.ariaHidden = "true";
    summary.append(" ", hint);
    if (count) summary.append(el("span", "lib-directory-count", String(count)));
    det.append(summary, body);
    foldBlock.append(det);
  };
  if (!aboutPage) {
    const detail = (obj.detail || "").trim();
    const prefix = `${obj.section} · `;
    const summary = detail.startsWith(prefix)
      ? detail
          .slice(prefix.length)
          .replace(/^(Record|Workplace) study\.\s*/, "")
      : detail;
    if (summary && summary !== obj.title && summary !== obj.section)
      infoCol.append(el("p", "lib-summary-copy", summary));
    const facts = tiles([
      ["Kind", obj.category],
      ["Quantity", `${obj.count} (${obj.basis})`],
      ["Section", obj.section === obj.title ? null : obj.section],
    ]);
    facts.classList.add("lib-fold-facts");
    foldBlock.append(facts);
  }
  // At most four sections (About or Actions, Notes, Section, Places & links);
  // every detail and link stays within them.
  if (aboutPage)
    addFold(
      "About",
      [
        ...drawPage(aboutPage),
        ...(actionsPage
          ? [el("h3", "lib-dir-subhead", "Actions"), ...drawPage(actionsPage)]
          : []),
      ],
      { open: true },
    );
  else if (actionsPage) addFold("Actions", drawPage(actionsPage));
  // The sentence above the sections is not said again in the notes.
  if (notesPage)
    addFold(
      "Notes",
      drawPage(notesPage).filter(
        (node) =>
          aboutPage || node?.tagName !== "P" || node.textContent !== obj.detail,
      ),
    );
  for (const page of otherInline) addFold(page.title, drawPage(page));
  const entriesIn = (groups) =>
    groups.reduce((total, group) => total + group.entries.length, 0);
  addFold(
    sectionGroups.length === 1 ? sectionGroups[0].heading : "Section",
    sectionGroups.map((group) =>
      directoryGroup(group, sectionGroups.length > 1),
    ),
    { count: entriesIn(sectionGroups) },
  );
  const places = locationsPage ? drawPage(locationsPage) : [];
  addFold(
    places.length && linkGroups.length
      ? "Places & links"
      : places.length
        ? "Locations"
        : linkGroups.length === 1
          ? linkGroups[0].heading
          : "Links",
    [
      ...places,
      ...linkGroups.map((group) =>
        directoryGroup(group, places.length > 0 || linkGroups.length > 1),
      ),
    ],
    { count: entriesIn(linkGroups) },
  );
  if (foldBlock.childElementCount) infoCol.append(foldBlock);
  if (modelIndex(models, modelKey) < 0) {
    const productsHref = obj.variants?.length
      ? location.pathname + "#products-models"
      : undefined;
    const line = pendingView(undefined, productsHref);
    if (modelKey) line.title = "No 3D view matches this selection.";
    viewCol.append(line);
  } else if (access.canView3d !== false) {
    const stage = el("div", "lib-viewer-box");
    viewCol.append(stage);
    onSetViewer(
      mountObjectViewer(
        stage,
        {
          object: item.object,
          status: item.status.status,
          lane: item.status.lane,
          models,
          floorId: item.floorId ?? null,
          modelKey,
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
      a.onclick = (e) => {
        e.preventDefault();
        import("./auth-modal.js").then(({ openAuthModal }) =>
          openAuthModal({ mode: "login", onSignedIn: () => location.reload() }),
        );
      };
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
