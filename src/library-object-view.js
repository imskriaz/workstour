import { installations } from "./status-installations.js";
import { mountObjectViewer } from "./status-viewer.js";
import { el } from "./library-home.js";

export function drawObjectOverview({
  item,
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
  if (access.canView3d !== false) {
    const stage = el("div", "lib-viewer-box");
    viewCol.append(stage);
    const models = item.floorDescriptor
      ? installations(item.object, item.floorDescriptor)
      : [];
    const specimen = models.length
      ? null
      : {
          entityType: "object",
          category: item.object.category,
          title: item.object.title,
          section: item.object.section,
          code: item.object.objectCode || item.floorCode || "ITEM",
          count: item.object.count,
        };
    onSetViewer(
      mountObjectViewer(
        stage,
        {
          object: item.object,
          status: item.status.status,
          lane: item.status.lane,
          models,
          specimen,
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
