import { modelIndex } from "./status-installations.js";
import { mountObjectViewer } from "./status-viewer.js";
import { el, pendingView } from "./library-home.js";
import { tiles } from "./info-blocks.js";
import { inventoryLinks } from "./library-inventory-article.js";

function sectionDirectory(item) {
  const directory = el("div", "lib-ov-folds lib-section-directory");
  for (const { heading, kind, entries } of inventoryLinks(item)) {
    const fold = el("details", "lib-ov-fold");
    const summary = el("summary", "lib-ov-fold-head", heading);
    summary.append(el("span", "lib-directory-count", entries.length));
    fold.append(summary);
    const body = el("div", "lib-ov-fold-body");
    for (const entry of entries) {
      const link = el("a", "lib-directory-link");
      link.href = "/library/" + kind + "/" + encodeURIComponent(entry.id);
      link.append(el("span", "", entry.label));
      if (entry.note) link.append(el("span", "lib-muted", entry.note));
      body.append(link);
    }
    fold.append(body);
    directory.append(fold);
  }
  return directory;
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
  const hasAbout = inlinePages.some((p) => p.title === "About");
  const facts = el("div", "info-body");
  facts.append(
    tiles([
      ["Kind", obj.category],
      ["Quantity", `${obj.count} (${obj.basis})`],
      ["Section", obj.section],
    ]),
  );
  if (!hasAbout)
    infoCol.append(
      el(
        "p",
        "lib-summary-copy",
        obj.detail ||
          `${obj.title} (${obj.category}) registered in ${obj.section}.`,
      ),
      facts,
    );
  if (inlinePages.length) {
    const stack = el("div", "lib-ov-folds lib-section-actions");
    for (const page of inlinePages) {
      const det = el("details", "lib-ov-fold");
      if (page.title === "About") det.open = true;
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
  const directory = sectionDirectory(item);
  if (directory.childElementCount) infoCol.append(directory);
  split.append(infoCol, viewCol);
  return split;
}
