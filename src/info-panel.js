// The park's one information panel: a window at the lower right with tabs
// along its top (AGENTS.md, one information panel rule). What can show in it
// is a view: the object selected, conversation with visitors, conversation
// with the crew. A view brings its own element and its own tabs; the window,
// its tab strip, its keyboard and its closing are here once.
import "./info-panel.css";
import "./info-blocks.css";
import { lookAside } from "./look-aside.js";

// While a control or a field in the panel has the focus these keys belong
// to it. The rest go on to the park, so a visitor can walk and read.
const FIELD = "input, textarea, select",
  OWN_KEYS = new Set([" ", "Enter", "Escape", "Tab", "Home", "End"]),
  STEP = { ArrowRight: 1, ArrowLeft: -1 };

export function infoPanel(host, hooks = {}) {
  const root = document.createElement("section");
  root.id = "info-panel";
  root.className = "talk-window together-glass";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Information");
  root.hidden = true;
  root.innerHTML = `
    <header class="talk-top">
      <div class="talk-tabs" role="tablist" aria-label="Information"></div>
      <button type="button" class="talk-close" aria-label="Close the panel" title="Close">✕</button>
    </header>`;
  host.append(root);
  const strip = root.querySelector(".talk-tabs"),
    views = new Map();
  let current = null,
    drawn = "",
    returnTo = null;

  const ordered = () => [...views.values()].sort((a, b) => a.order - b.order);
  // The open view has nothing left: the next that has something to say
  // takes its place, or the window closes.
  function fallback() {
    const next = ordered().find((view) => view.tabs().length && !view.idle?.());
    if (next) open(next.id);
    else close();
  }

  function render() {
    // Opening renders the latest tabs once every view has registered.
    if (root.hidden) return;
    // The view that is open shows all its tabs, any other just one, so the
    // strip stays short: an object's five tabs and Chat beside them.
    const tabs = ordered().flatMap((view) => {
      const own = view.tabs();
      if (view !== current && view.idle?.()) return [];
      if (view === current || own.length < 2)
        return own.map((tab) => ({ ...tab, view }));
      return [{ ...view.brief(), key: "", view }];
    });
    const selected = current?.key?.();
    // Redrawn only when it changes, so a press is never lost to a tab that
    // was replaced between pointer down and up.
    const look = tabs
      .map((t) => `${t.view.id}/${t.key}:${t.title}:${t.badge ?? ""}`)
      .concat(`${current?.id}/${selected}`)
      .join("|");
    if (look === drawn) return;
    drawn = look;
    const held = strip.contains(document.activeElement);
    strip.replaceChildren(
      ...tabs.map(({ view, key, title, badge }) => {
        const tab = document.createElement("button"),
          on = view === current && key === selected;
        tab.type = "button";
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", String(on));
        tab.setAttribute("aria-controls", view.element.id);
        tab.tabIndex = on ? 0 : -1;
        tab.dataset.view = view.id;
        tab.dataset.tab = key;
        tab.title = title;
        const label = document.createElement("span");
        label.className = "talk-tab-label";
        label.textContent = title;
        tab.append(label);
        if (badge) {
          const count = document.createElement("span");
          count.className = "badge";
          count.textContent = badge > 9 ? "9+" : badge;
          tab.append(count);
        }
        return tab;
      }),
    );
    const on = strip.querySelector('[aria-selected="true"]');
    if (held) on?.focus({ preventScroll: true });
    // Keep the open tab in sight in a strip that scrolls.
    if (on) {
      const { offsetLeft: left, offsetWidth: width } = on;
      if (left < strip.scrollLeft) strip.scrollLeft = left;
      else if (left + width > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = left + width - strip.clientWidth;
    }
  }

  function open(id, key) {
    const view = views.get(id);
    if (!view) return;
    if (current !== view) {
      current?.hidden?.();
      current = view;
    }
    for (const other of views.values()) {
      other.element.hidden = other !== view;
      other.tool?.classList.toggle("is-away", other !== view);
    }
    root.dataset.view = id;
    if (root.hidden) {
      returnTo = root.contains(document.activeElement)
        ? null
        : document.activeElement;
      root.hidden = false;
    }
    view.select(key ?? view.key());
    render();
    hooks.opened?.(id);
  }
  function close() {
    if (root.hidden) return;
    const held = root.contains(document.activeElement);
    root.hidden = true;
    current?.hidden?.();
    for (const view of views.values()) view.closed?.();
    render();
    if (held)
      (returnTo?.isConnected ? returnTo : hooks.home?.())?.focus?.({
        preventScroll: true,
      });
    returnTo = null;
    hooks.closed?.();
  }

  root.querySelector(".talk-close").onclick = close;
  strip.onclick = (event) => {
    const tab = event.target.closest("[data-tab]");
    if (tab) open(tab.dataset.view, tab.dataset.tab || undefined);
  };
  strip.addEventListener("keydown", (event) => {
    const tabs = [...strip.children],
      at = tabs.indexOf(document.activeElement);
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : STEP[event.key]
            ? (at + STEP[event.key] + tabs.length) % tabs.length
            : -1;
    if (at < 0 || to < 0) return;
    event.preventDefault();
    event.stopPropagation();
    open(tabs[to].dataset.view, tabs[to].dataset.tab || undefined);
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      return close();
    }
    if (event.target.closest(FIELD) || OWN_KEYS.has(event.key))
      event.stopPropagation();
  });

  return {
    element: root,
    // A view: { id, order, element, tool?, tabs(), brief(), key(), select(key),
    // hidden?(), closed?() }. Its element is shown while one of its tabs is
    // open; brief() is the one tab that stands for it while another view is,
    // left out while idle?.() says there is nothing in it to go to.
    add(view) {
      if (views.has(view.id)) throw Error(`The panel has a ${view.id} already`);
      if (!view.element.id) view.element.id = `info-${view.id}`;
      view.element.hidden = true;
      view.element.setAttribute("role", "tabpanel");
      views.set(view.id, view);
      root.append(view.element);
      // A link of its own stands in the title bar while the view is open.
      if (view.tool) {
        root.querySelector(".talk-close").before(view.tool);
      }
      render();
      return {
        open: (key) => open(view.id, key),
        close: () => current === view && close(),
        // The view has fewer or other tabs now.
        changed() {
          if (current === view && !view.tabs().length && !root.hidden)
            fallback();
          else render();
        },
        get showing() {
          return !root.hidden && current === view;
        },
        remove() {
          const showing = !root.hidden && current === view;
          views.delete(view.id);
          view.element.remove();
          view.tool?.remove();
          if (current === view) current = null;
          if (showing) fallback();
          else render();
        },
      };
    },
    close,
    // How far to turn the view so that what is spoken of stays beside the
    // panel and not behind it.
    aside() {
      if (root.hidden) return { yaw: 0, pitch: 0 };
      const hostBox = host.getBoundingClientRect(),
        box = root.getBoundingClientRect();
      return lookAside(
        {
          left: box.left - hostBox.left,
          right: box.right - hostBox.left,
          top: box.top - hostBox.top,
          bottom: box.bottom - hostBox.top,
        },
        hostBox.width,
        hostBox.height,
        current?.id === "object",
      );
    },
    get active() {
      return !root.hidden;
    },
    get view() {
      return root.hidden ? null : current?.id;
    },
    dispose: () => root.remove(),
  };
}
