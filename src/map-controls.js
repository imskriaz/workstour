import { campusById, FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { campusTransfersFor } from "../shared/campus-transfers.js";
import { mapName } from "./map-names.js";

export function node(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}
export function row(key, value, code, name) {
  const button = node("button");
  button.type = "button";
  button.dataset[key] = value;
  if (code) button.append(node("b", code));
  button.append(node("span", name));
  return button;
}

export function campusTransferRows(floorId, selectFloor) {
  return campusTransfersFor(floorId).map((transfer) => {
    const outgoing = transfer.from === floorId,
      other = FLOORS[(outgoing ? transfer.to : transfer.from) - 1],
      campus = mapName(campusById(other.campus)),
      button = row(
        "campusTransfer",
        transfer.id,
        "",
        `Material transfer ${outgoing ? "to" : "from"} ${campus} · ${other.name}`,
      );
    button.className = "neighbor";
    const basis = transfer.basis === "design" ? " · Park design route" : "";
    button.firstElementChild.append(
      node("small", `${transfer.label} · ${transfer.carrier}${basis}`),
    );
    button.onclick = () => selectFloor(other.id);
    return button;
  });
}

const count = (n, thing) => `${n} ${thing}${n === 1 ? "" : "s"}`;

// A campus is called by its map name everywhere: on its pin, in search and
// at the head of its panel.
export function mapSelectionText(campus, building, floor) {
  const title =
    floor?.name ?? building?.short ?? (campus && mapName(campus)) ?? "Park map";
  const caption = floor
    ? `${building.code} · ${floor.code} · Storey ${floor.level + 1}`
    : building
      ? `${building.code} · ${count(building.last - building.first + 1, "floor")}`
      : campus
        ? `${count(campus.buildings.length, "building")} · ${count(campus.floors.length, "floor")}`
        : `${PUBLIC_CAMPUSES.length} campuses`;
  const drawingLabel = campus
    ? title + " on the park map"
    : `Map of all ${PUBLIC_CAMPUSES.length} campuses`;
  const level = floor
    ? "floor"
    : building
      ? "building"
      : campus
        ? "campus"
        : "overview";
  return { title, caption, drawingLabel, level };
}
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.4"/><path d="m15.4 15.4 4.4 4.4"/>',
  here: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2.5V6m0 12v3.5M2.5 12H6m12 0h3.5"/>',
  overview: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  view: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    "</svg>"
  );
}
export function mapControls() {
  const root = node("section");
  root.className = "campus-explorer";
  root.setAttribute("aria-label", "Interactive park map");
  root.innerHTML =
    '<svg data-map-drawing tabindex="0" role="group" aria-label="Map of all campuses"></svg>' +
    '<form class="map-search" role="search"><input type="search" role="combobox" data-map-directory-toggle data-map-search aria-label="Search the park" aria-autocomplete="list" aria-expanded="false" aria-controls="park-search-results" autocomplete="off" placeholder="Search park…">' +
    '<button type="button" data-map-search-clear aria-label="Clear search" hidden>' +
    icon("close") +
    '</button><button type="submit" aria-label="Find places">' +
    icon("search") +
    '</button></form><div class="map-directory-pop" hidden><div class="map-result-kinds" role="group" aria-label="Show one kind of result" hidden></div><div id="park-search-results" role="listbox" aria-label="Park search results" data-map-directory></div><p role="status" hidden>No matching places or equipment.</p><p class="map-result-more" hidden></p></div>' +
    '<aside class="map-index" id="park-place-details" aria-labelledby="park-place-name" hidden><div class="map-detail-header"><button type="button" data-map-back aria-label="Back one map level">' +
    icon("back") +
    '</button><div><h2 id="park-place-name" data-map-title tabindex="-1"></h2><p data-map-caption></p></div></div><div data-map-content></div><div class="map-detail-actions"></div></aside>' +
    '<div class="map-zoom-controls"><button type="button" data-map-here aria-label="Show where I am" title="Show where I am" hidden>' +
    icon("here") +
    '</button><button type="button" data-map-overview aria-label="Show all campuses" title="Show all campuses">' +
    icon("overview") +
    '</button><button type="button" data-map-in aria-label="Zoom in" title="Zoom in">' +
    icon("plus") +
    '</button><button type="button" data-map-out aria-label="Zoom out" title="Zoom out">' +
    icon("minus") +
    "</button></div>" +
    '<div class="map-mode"><button type="button" data-map-mode aria-label="Live 3D" aria-pressed="false" title="Switch to live 3D">' +
    icon("view") +
    "</button></div>" +
    '<div class="map-attribution"><span class="map-compass" role="img" aria-label="North"><svg viewBox="0 0 12 18" aria-hidden="true"><path fill="#254439" d="M6 1 11 16 6 13Z"/><path fill="#8b9c86" d="M6 1 6 13 1 16Z"/></svg></span><span>Park design</span><span class="map-scale" aria-hidden="true"></span></div>';
  return root;
}

// The kinds of result a search can return, in the order they are offered,
// and how many rows are drawn at once (a design value: more is a longer
// scroll, not more help).
const RESULT_KINDS = [
  { type: "campus", name: "Campuses", tag: "Campus" },
  { type: "building", name: "Buildings", tag: "Building" },
  { type: "floor", name: "Floors", tag: "Floor" },
  { type: "equipment", name: "Equipment", tag: "Equipment" },
];
const RESULT_ROWS = 60;

export function parkSearch(root, find, select) {
  const input = root.querySelector("[data-map-search]"),
    form = input.form,
    clear = form.querySelector("[data-map-search-clear]"),
    submit = form.querySelector("[type=submit]"),
    popup = root.querySelector(".map-directory-pop"),
    kinds = popup.querySelector(".map-result-kinds"),
    results = popup.querySelector("[data-map-directory]"),
    empty = popup.querySelector("[role='status']"),
    more = popup.querySelector(".map-result-more");
  let committed = "",
    active = -1,
    kind = "",
    matches = [];
  // One button per kind found, so a broad search can be narrowed to the
  // floors or the equipment without retyping it.
  function offerKinds(found) {
    const counts = {};
    for (const { type } of found) counts[type] = (counts[type] ?? 0) + 1;
    if (!counts[kind]) kind = "";
    const offered = RESULT_KINDS.filter(({ type }) => counts[type]);
    kinds.hidden = offered.length < 2;
    kinds.replaceChildren(
      ...[{ type: "", name: "All" }, ...offered].map(({ type, name }) => {
        const button = node("button", name + " ");
        button.type = "button";
        button.dataset.resultKind = type;
        button.setAttribute("aria-pressed", String(type === kind));
        button.append(
          node("small", String(type ? counts[type] : found.length)),
        );
        return button;
      }),
    );
    return kind ? found.filter(({ type }) => type === kind) : found;
  }
  function highlight(index) {
    results.children[active]?.setAttribute("aria-selected", "false");
    active = index;
    const option = results.children[active];
    if (option) {
      option.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }
  function show() {
    const shown = offerKinds(find(input.value));
    matches = shown.slice(0, RESULT_ROWS);
    more.hidden = shown.length <= RESULT_ROWS;
    more.textContent = `Showing ${RESULT_ROWS} of ${shown.length}. Type more to narrow the list.`;
    highlight(-1);
    results.replaceChildren(
      ...matches.map((match, index) => {
        const option = row("mapResult", index, "", match.label);
        option.dataset.resultType = match.type;
        if (match.type === "campus")
          option.dataset.pickCampus = match.campus.slug;
        if (match.context)
          option.firstElementChild.append(node("small", match.context));
        const tag = node(
          "i",
          RESULT_KINDS.find(({ type }) => type === match.type)?.tag,
        );
        tag.className = "map-result-tag";
        option.append(tag);
        option.id =
          match.type === "campus"
            ? `map-place-${match.campus.slug}`
            : `map-result-${index}`;
        option.tabIndex = -1;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        return option;
      }),
    );
    empty.hidden = matches.length !== 0;
    clear.hidden = !input.value;
    popup.hidden = false;
    input.setAttribute("aria-expanded", "true");
    submit.tabIndex = 0;
  }
  function close() {
    input.value = committed;
    clear.hidden = !committed;
    highlight(-1);
    popup.hidden = true;
    input.setAttribute("aria-expanded", "false");
    // Closed, the field itself is the way in: one stop for the keyboard.
    submit.tabIndex = -1;
  }
  input.onclick = input.oninput = show;
  // A fresh search starts with every kind of result.
  input.onfocus = () => {
    kind = "";
    input.select();
    show();
  };
  kinds.onclick = (event) => {
    const button = event.target.closest("[data-result-kind]");
    if (!button) return;
    kind = button.dataset.resultKind;
    show();
    kinds
      .querySelector(`[data-result-kind="${kind}"]`)
      ?.focus({ preventScroll: true });
  };
  clear.onclick = () => {
    kind = "";
    committed = input.value = "";
    input.focus({ preventScroll: true });
    show();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    // Beside a place's name it is only the button that opens the search.
    if (popup.hidden) return input.focus({ preventScroll: true });
    const match = matches[active >= 0 ? active : 0];
    if (match && (active >= 0 || input.value.trim())) select(match);
  };
  results.onclick = (event) => {
    const option = event.target.closest("[data-map-result]");
    if (option) select(matches[option.dataset.mapResult]);
  };
  form.onkeydown = (event) => {
    // Tab from Find moves on to the kind buttons when there are some.
    if (
      event.key === "Tab" &&
      !event.shiftKey &&
      event.target.type === "submit" &&
      kinds.hidden
    )
      close();
    if (event.isComposing || event.target !== input) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (popup.hidden) show();
      const count = results.children.length;
      if (count)
        highlight(
          event.key === "ArrowDown"
            ? (active + 1) % count
            : active <= 0
              ? count - 1
              : active - 1,
        );
    } else if (event.key === "Enter" && event.repeat) event.preventDefault();
  };
  // The path is fixed when the click starts, so a kind button replaced by its
  // own click still counts as inside the list.
  document.addEventListener("click", (event) => {
    const path = event.composedPath();
    if (!popup.hidden && !path.includes(form) && !path.includes(popup)) close();
  });
  for (const area of [form, popup])
    area.addEventListener("focusout", (event) => {
      if (
        event.relatedTarget &&
        !form.contains(event.relatedTarget) &&
        !popup.contains(event.relatedTarget)
      )
        close();
    });
  return {
    input,
    popup,
    close,
    select(label = "") {
      committed = label;
      close();
    },
  };
}

// The place panel shows whatever is selected; the back button and "Show all
// campuses" put it away, so it needs no button of its own.
export function mapPlacePanel(root, drawing) {
  const panel = root.querySelector(".map-index");
  return {
    select(campus) {
      panel.hidden = !campus;
    },
    insets() {
      const canvas = drawing.getBoundingClientRect(),
        box = panel.getBoundingClientRect(),
        visible =
          !panel.hidden && getComputedStyle(panel).visibility === "visible";
      const margins = {
        top: 60,
        left: 16,
        right: 60,
        bottom: 28,
      };
      // On an upright phone the map in view is what is left under the panel;
      // with the phone turned, what is beside it. The buttons stand in a
      // column at the right.
      if (
        visible &&
        canvas.width <= 550 &&
        canvas.bottom - box.bottom > canvas.right - box.right
      ) {
        margins.top = Math.min(
          box.bottom - canvas.top + 10,
          canvas.height * 0.6,
        );
        margins.bottom = 40;
      } else if (visible)
        margins.left = Math.min(
          box.right - canvas.left + 44,
          canvas.width * 0.49,
        );
      return margins;
    },
  };
}
