import { completionIcon } from "./status-lanes.js";
import { openStatusDetail } from "./status-detail.js";
const root = () => document.getElementById("campus-board-root");
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function findFocus(key) {
  return [...root().querySelectorAll("[data-campus-focus]")].find(
    (node) => node.dataset.campusFocus === key,
  );
}

const returnTo = (key) => () => findFocus(key) ?? findFocus("heading");

function selectionRow({
  key,
  reference,
  title,
  lane,
  label,
  data,
  value,
  selected,
  onSelect,
  detail,
}) {
  const row = element("div", "task-card campus-row");
  const progress = element("button", "campus-progress");
  progress.type = "button";
  progress.dataset.progress = "";
  progress.dataset.campusFocus = `${key}-progress`;
  progress.setAttribute("aria-haspopup", "dialog");
  const name = reference === "GLOBAL" ? title : `${reference} ${title}`;
  progress.setAttribute("aria-label", `Details for ${name} · ${label}`);
  progress.title = `Open details for ${name}`;
  progress.append(completionIcon(lane, label));

  function openModal(focusKey) {
    const restore = returnTo(focusKey);
    onSelect();
    openStatusDetail({ ...detail(), returnTo: restore });
  }
  progress.addEventListener("click", () =>
    openModal(progress.dataset.campusFocus),
  );

  const button = element("button", "campus-select");
  button.type = "button";
  button.dataset[data] = value;
  button.dataset.campusFocus = key;
  button.setAttribute("aria-pressed", String(selected));
  const idBadge = element("span", "card-id campus-id-trigger", reference);
  idBadge.title = `Open details for ${name}`;
  const nameBlock = element("span", "campus-card-name");
  button.title = `Select ${title}`;
  nameBlock.append(element("span", "card-title", title));
  button.append(idBadge, nameBlock);

  // Clicking the ID chip opens the detail modal; clicking anywhere else on
  // the row only selects it so the next column updates in place.
  button.addEventListener("click", (event) => {
    if (event.target.closest(".campus-id-trigger")) {
      openModal(key);
      return;
    }
    onSelect();
  });
  row.append(progress, button);
  return row;
}

function boardColumn(key, label, cards, count, empty) {
  const column = element("section", "kanban-column campus-column");
  column.dataset.campusColumn = key;
  column.dataset.campusFocus = `column-${key}`;
  column.tabIndex = 0;
  const heading = element("h3", "", label);
  heading.id = `campus-column-${key}`;
  const header = element("div", "column-heading");
  header.append(heading, element("span", "column-count", count));
  column.setAttribute("aria-labelledby", heading.id);
  const stack = element("div", "task-stack");
  if (cards.length) stack.append(...cards);
  else stack.append(element("p", "column-empty", empty));
  column.append(header, stack);
  return column;
}

function columnScroll(panel) {
  return new Map(
    [...panel.querySelectorAll("[data-campus-column]")].map((column) => [
      column.dataset.campusColumn,
      column.scrollTop,
    ]),
  );
}

export {
  root,
  element,
  findFocus,
  returnTo,
  selectionRow,
  boardColumn,
  columnScroll,
};
