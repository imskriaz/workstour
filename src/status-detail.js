import { mountObjectViewer } from "./status-viewer.js";

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderDescription(
  target,
  description,
  { collapse = true } = {},
) {
  target.replaceChildren();
  const text = String(description ?? "").trim();
  const parts = (text.match(/[^.!?]+(?:[.!?]+(?:\s+|$)|$)/g) ?? [])
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    target.classList.remove("is-multi");
    target.textContent = text;
    return;
  }
  target.classList.add("is-multi");
  if (collapse && parts.length >= 3) {
    const lead = element("span", "desc-lead", parts[0]);
    const more = element("details", "desc-more");
    const sum = element(
      "summary",
      "",
      `Details (${parts.length - 1} more ${parts.length - 1 === 1 ? "note" : "notes"})`,
    );
    const list = element("div", "desc-more-list");
    for (const part of parts.slice(1))
      list.append(element("span", "desc-line", part));
    more.append(sum, list);
    target.append(lead, more);
    return;
  }
  for (const part of parts) target.append(element("span", "desc-line", part));
}

let detail;
let restoreFocus;
let activeViewer;

function stopViewer() {
  activeViewer?.dispose();
  activeViewer = undefined;
}

function detailDialog() {
  const dialog = element("dialog", "status-detail");
  dialog.id = "status-detail";
  const header = element("header", "status-detail-header");
  const headingWrap = element("div", "status-detail-heading");
  const codeTag = element("span", "status-detail-code");
  codeTag.hidden = true;
  const title = element("h2", "status-detail-title");
  title.id = "status-detail-title";
  const badge = element("span", "status-detail-badge");
  badge.hidden = true;
  headingWrap.append(codeTag, title, badge);
  dialog.setAttribute("aria-labelledby", title.id);

  const close = element("button", "detail-button");
  close.type = "button";
  close.dataset.detailClose = "";
  close.setAttribute("aria-label", "Close");
  close.title = "Close (Esc)";
  close.autofocus = true;
  const closeSvg = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "svg",
  );
  closeSvg.setAttribute("viewBox", "0 0 16 16");
  closeSvg.setAttribute("aria-hidden", "true");
  closeSvg.innerHTML =
    '<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>';
  close.append(closeSvg);
  function dismiss() {
    // A refresh can replace the original trigger. Resolve its replacement
    // now, before the next key press, instead of in the queued close event.
    const restore = restoreFocus;
    restoreFocus = undefined;
    dialog.close();
    restore?.()?.focus();
  }
  close.addEventListener("click", dismiss);
  dialog.addEventListener("cancel", (event) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    dismiss();
  });

  const extLink = document.createElement("a");
  extLink.className = "detail-ext-link";
  extLink.target = "_blank";
  extLink.rel = "noopener noreferrer";
  extLink.textContent = "Details ↗";
  extLink.title = "Open full Library page in new tab";
  extLink.hidden = true;

  header.append(headingWrap, extLink, close);
  const body = element("div", "status-detail-body");
  dialog.append(header, body);
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    stopViewer();
    dialog.classList.remove("is-expanded");
    delete dialog.dataset.hasModel;
    extLink.hidden = true;
    // A flow that is running stops with its window.
    body.stopPage?.();
    body.replaceChildren();
    const restore = restoreFocus;
    restoreFocus = undefined;
    // A progress refresh can close the dialog without a visitor action.
    if (
      document.activeElement === document.body ||
      dialog.contains(document.activeElement)
    )
      restore?.()?.focus();
  });
  document.body.append(dialog);
  return { dialog, title, codeTag, badge, extLink, body, close };
}

// Unified 3-tab pattern matching Library and the 3D app:
// Overview (summary + primary action), Content (all collapsible folds),
// History (review / check / acceptance record).
function buildMergedContent(pages, stopList) {
  const folds = element("div", "wt-folds");
  pages.forEach((p, idx) => {
    const det = element("details", "wt-fold");
    det.append(element("summary", "wt-fold-head", p.title));
    const body = element("div", "wt-fold-body info-body");
    let loaded = false;
    const mount = () => {
      if (loaded) return;
      loaded = true;
      const nodes = p.draw();
      for (const n of nodes) if (n?.stop) stopList.push(n.stop);
      body.append(...nodes);
    };
    det.addEventListener("toggle", () => {
      if (det.open) mount();
    });
    if (idx === 0 && pages.length === 1) {
      det.open = true;
      mount();
    }
    det.append(body);
    folds.append(det);
  });
  return [folds];
}

function buildStatusHistory(rows = [], badge = null) {
  const dl = element("dl", "status-detail-fields");
  const keep = new Set([
    "status",
    "review",
    "evidence",
    "sign-off",
    "signoff",
    "verified",
    "updated",
  ]);
  let count = 0;
  if (badge?.label) {
    dl.append(element("dt", "", "State"), element("dd", "", badge.label));
    count++;
  }
  for (const [label, value] of rows) {
    if (value == null || value === "") continue;
    if (!keep.has(String(label).toLowerCase())) continue;
    const dd = element("dd");
    dd.append(value);
    dl.append(element("dt", "", label), dd);
    count++;
  }
  const note = element(
    "p",
    "status-detail-description",
    count
      ? "Baseline review status shown above. Full discussion and changelog revisions live on the Library page (Details ↗)."
      : "No review history recorded yet. Use Details ↗ to add notes or edits in the Library.",
  );
  return count ? [dl, note] : [note];
}

function addPages(container, pages, rows = [], badge = null) {
  const strip = element("div", "status-pages"),
    overviewNodes = [...container.children],
    page = element("div", "info-body status-info");
  strip.setAttribute("role", "tablist");
  strip.setAttribute("aria-label", "Details");
  page.tabIndex = 0;
  page.setAttribute("role", "tabpanel");
  page.id = "status-page";
  let stops = [];
  const stopPage = () => {
    for (const stop of stops) stop();
    stops = [];
  };
  container.stopPage = stopPage;
  const defs = [
    ["Overview", () => overviewNodes],
    ["Content", () => buildMergedContent(pages, stops)],
    ["History", () => buildStatusHistory(rows, badge)],
  ];
  function open(index) {
    stopPage();
    page.setAttribute("aria-labelledby", "detail-tab-" + index);
    const content = defs[index][1]();
    page.classList.toggle("info-body", index > 0);
    page.replaceChildren(...content);
    page.scrollTop = 0;
    [...strip.children].forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      if (i === index)
        tab.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
  }
  defs.forEach(([title], index) => {
    const tab = element("button", "", title);
    tab.type = "button";
    tab.id = "detail-tab-" + index;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", page.id);
    tab.onclick = () => open(index);
    strip.append(tab);
  });
  strip.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key],
      tabs = [...strip.children],
      at = tabs.indexOf(document.activeElement);
    if (at < 0 || (!step && !["Home", "End"].includes(event.key))) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (at + step + tabs.length) % tabs.length;
    open(next);
    tabs[next].focus();
  };
  container.replaceChildren(strip, page);
  open(0);
}

export function openStatusDetail({
  kind,
  title,
  code,
  href,
  badge,
  pages,
  rows = [],
  description,
  action,
  view,
  returnTo,
}) {
  detail ??= detailDialog();
  const {
    dialog,
    title: heading,
    codeTag,
    badge: badgeEl,
    extLink,
    body,
    close,
  } = detail;
  stopViewer();
  body.stopPage?.();
  dialog.classList.remove("is-expanded");
  restoreFocus = returnTo;
  dialog.dataset.detailKind = kind;
  heading.textContent = title;
  const linkHref =
    href ||
    (kind === "object" && view?.object?.id
      ? `/library/object/${encodeURIComponent(view.object.id)}`
      : "");
  if (linkHref) {
    extLink.href = linkHref;
    extLink.hidden = false;
  } else {
    extLink.hidden = true;
  }

  if (code) {
    codeTag.textContent = code;
    codeTag.hidden = false;
  } else {
    codeTag.textContent = "";
    codeTag.hidden = true;
  }

  if (badge?.label) {
    badgeEl.textContent = badge.label;
    badgeEl.dataset.lane = badge.lane ?? "unverified";
    badgeEl.hidden = false;
  } else {
    badgeEl.textContent = "";
    delete badgeEl.dataset.lane;
    badgeEl.hidden = true;
  }

  const infoHost = view ? element("div", "object-info-pane") : body;
  const list = element("dl", "status-detail-fields");
  for (const [label, value] of rows) {
    if (value == null || value === "") continue;
    const definition = element("dd");
    definition.append(value);
    list.append(element("dt", "", label), definition);
  }
  const content = [list];
  if (description) {
    const p = element("p", "status-detail-description");
    renderDescription(p, description);
    content.push(p);
  }
  if (action) {
    const button = element(
      "button",
      "detail-button detail-primary",
      action.label,
    );
    button.type = "button";
    button.dataset.viewFloors = "";
    button.addEventListener("click", () => {
      restoreFocus = undefined;
      dialog.close();
      action.run();
    });
    content.push(button);
  }
  infoHost.replaceChildren(...content);
  if (pages?.length) addPages(infoHost, pages, rows, badge);

  if (view) {
    const hasModel = true;
    dialog.dataset.hasModel = String(hasModel);
    const layout = element("div", "object-modal-layout");
    const stage = element("div", "object-stage");
    layout.append(stage, infoHost);
    body.replaceChildren(layout);
    body.stopPage = () => infoHost.stopPage?.();
    activeViewer = mountObjectViewer(
      stage,
      { ...view, lane: badge?.lane ?? "unverified" },
      {
        onExpand: (on) => dialog.classList.toggle("is-expanded", on),
      },
    );
  } else {
    delete dialog.dataset.hasModel;
  }

  if (!dialog.open) {
    dialog.showModal();
    close.focus();
    dialog.scrollTop = 0;
  }
  return infoHost;
}
