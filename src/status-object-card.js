import { installations, shortCode } from "./status-installations.js";
import { returnTo } from "./status-columns.js";
import { element, openStatusDetail } from "./status-detail.js";
import { completionIcon } from "./status-lanes.js";
import { objectProgress, otherLocations } from "./status-object.js";
import { objectPages } from "./status-object-info.js";

export function objectCard(object, { floor, location, inventory }) {
  const { status, lane } = objectProgress(object);
  const key = `object-${object.id}`;
  const card = element("button", "task-card compact-card");
  card.type = "button";
  card.setAttribute("aria-haspopup", "dialog");
  card.dataset.campusFocus = key;
  card.dataset.objectId = object.id;
  const models = installations(object, floor);
  const code = shortCode(object, floor, inventory);
  card.append(
    completionIcon(lane, status),
    element("span", "card-id", code),
    element("span", "card-title", `${object.title} · ${object.count}`),
  );
  card.title = [models[0]?.code ?? code, object.category, object.title].join(
    " · ",
  );
  card.addEventListener("click", () => {
    const locations = otherLocations(inventory, object, location);
    openStatusDetail({
      kind: "object",
      code: models[0]?.code ?? code,
      badge: { label: status, lane },
      view: { object, status, models },
      title: object.title,
      pages: objectPages(object, location, locations, models),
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
