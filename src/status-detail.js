import { openObjectViewer } from "./status-viewer.js";
export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let detail;
let restoreFocus;
function detailDialog() {
  const dialog = element("dialog", "status-detail");
  dialog.id = "status-detail";
  const header = element("header", "status-detail-header");
  const title = element("h2", "status-detail-title");
  title.id = "status-detail-title";
  dialog.setAttribute("aria-labelledby", title.id);

  const close = element("button", "detail-button", "×");
  close.type = "button";
  close.dataset.detailClose = "";
  close.setAttribute("aria-label", "Close");
  close.title = "Close";
  close.autofocus = true;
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
  const view = element("button", "detail-button detail-view", "View");
  view.type = "button";
  view.hidden = true;
  view.setAttribute("aria-label", "View object");
  view.setAttribute("aria-haspopup", "dialog");
  const actions = element("span", "detail-header-actions");
  actions.append(view, close);
  header.append(title, actions);

  const body = element("div", "status-detail-body");
  dialog.append(header, body);
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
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
  return { dialog, title, body, close, view };
}

// Beside its status, what else there is to read of the thing, one tab each.
function addPages(body, pages) {
  const strip = element("div", "status-pages"),
    status = [...body.children],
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
  body.stopPage = stopPage;
  function open(index) {
    stopPage();
    page.setAttribute("aria-labelledby", "detail-tab-" + index);
    const content = index ? pages[index - 1].draw() : status;
    stops = content.map((item) => item.stop).filter(Boolean);
    page.classList.toggle("info-body", index > 0);
    page.replaceChildren(...content);
    page.scrollTop = 0;
    [...strip.children].forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
  }
  ["Status", ...pages.map(({ title }) => title)].forEach((title, index) => {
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
  body.replaceChildren(strip, page);
  open(0);
}

export function openStatusDetail({
  kind,
  title,
  pages,
  rows,
  description,
  action,
  view,
  returnTo,
}) {
  detail ??= detailDialog();
  const { dialog, title: heading, body, close } = detail;
  detail.view.onclick = view ? () => openObjectViewer(view, detail.view) : null;
  detail.view.hidden = !view;
  restoreFocus = returnTo;
  dialog.dataset.detailKind = kind;
  heading.textContent = title;
  const list = element("dl", "status-detail-fields");
  for (const [label, value] of rows) {
    if (value == null || value === "") continue;
    const definition = element("dd");
    definition.append(value);
    list.append(element("dt", "", label), definition);
  }
  body.stopPage?.();
  body.replaceChildren(list);
  if (description)
    body.append(element("p", "status-detail-description", description));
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
    body.append(button);
  }
  if (pages?.length) addPages(body, pages);
  if (!dialog.open) {
    dialog.showModal();
    close.focus();
    dialog.scrollTop = 0;
  }
  return body;
}
