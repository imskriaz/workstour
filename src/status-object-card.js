import { viewerModels, shortCode } from "./status-installations.js";
import { withProductModels } from "../core/product-models.js";
import { returnTo } from "./status-columns.js";
import { element, openStatusDetail } from "./status-detail.js";
import { completionIcon } from "./status-lanes.js";
import { objectProgress, otherLocations } from "./status-object.js";
import { statusObjectDetail } from "./status-object-info.js";
import { loadTeaching } from "./teaching-text.js";

export function viewBadge(extraClass = "") {
  const badge = document.createElement("span");
  badge.className = extraClass
    ? `card-view-icon ${extraClass}`
    : "card-view-icon";
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", "3D preview available");
  badge.title =
    "3D preview available. Check the viewer label for design geometry or measured status.";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<path d="M8 1.6 13.8 4.8v6.4L8 14.4 2.2 11.2V4.8L8 1.6Z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M2.2 4.8 8 8l5.8-3.2M8 8v6.4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" opacity=".7"/>';
  badge.append(svg);
  return badge;
}

export function objectCard(entry, { floor, location, inventory }) {
  const object = withProductModels(entry);
  const { status, lane } = objectProgress(object);
  const key = `object-${object.id}`;
  const card = element("button", "task-card compact-card object-card");
  card.type = "button";
  card.setAttribute("aria-haspopup", "dialog");
  card.dataset.campusFocus = key;
  card.dataset.objectId = object.id;
  const models = viewerModels(object, floor);
  const code = shortCode(object, floor, inventory);
  const displayCode =
    models[0]?.reference || models[0]?.park ? code : (models[0]?.code ?? code);
  const hasModel = models.length > 0;
  card.dataset.hasModel = String(hasModel);
  const marks = element("span", "card-marks");
  marks.append(completionIcon(lane, status));
  if (hasModel) marks.append(viewBadge());
  card.append(
    marks,
    element("span", "card-id", code),
    element("span", "card-title", `${object.title} · ${object.count}`),
  );
  card.title = [
    displayCode,
    object.category,
    object.title,
    status,
    hasModel ? "3D preview available" : "No 3D model yet",
  ].join(" · ");
  // Asked for as the press begins, so it is usually there when it ends.
  card.addEventListener("pointerdown", () => loadTeaching().catch(() => {}));
  card.addEventListener("click", async () => {
    // The details still open without the guide.
    await loadTeaching().catch(() => {});
    const locations = otherLocations(inventory, object, location);
    const { pages, extra } = statusObjectDetail(
      object,
      location,
      locations,
      models,
    );
    openStatusDetail({
      kind: "object",
      code: displayCode,
      badge: { label: status, lane },
      view: { object, status, models, floorId: floor?.id ?? null },
      title: object.title,
      pages,
      extra,
      rows: [
        ["Status", status],
        ["Category", object.category],
        ["Count", object.count + " (" + object.basis + ")"],
        ["Section", object.section],
        ["Location", location],
      ],
      returnTo: returnTo(key),
    });
  });
  return card;
}
