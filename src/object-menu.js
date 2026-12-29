// The menu a right click opens on a thing in the park: what it is, and what
// can be done with it. Its first entry is always what a plain click would do,
// so the menu adds a way in and takes none away. It also opens from the menu
// key or Shift+F10 for what is ahead, and from a long press where the browser
// sends one.
const $ = (selector) => document.querySelector(selector);

export function createObjectMenu({ onClose = () => {} } = {}) {
  const menu = $("#object-menu");
  let pick = null,
    // True from a press that closed the menu until that press is released, so
    // the same press does not also act on the park behind.
    swallowing = false;

  function close(restore = true) {
    if (menu.hidden) return;
    menu.hidden = true;
    pick = null;
    if (restore) onClose();
  }
  // `spec` is { x, y, title, about, actions: [{ id, label }] } with x and y in
  // page pixels; `choose(id)` is called with the action picked.
  function open(spec, choose) {
    menu.replaceChildren();
    const title = document.createElement("p");
    title.className = "menu-title";
    title.textContent = spec.title;
    menu.append(title);
    if (spec.about) {
      const about = document.createElement("p");
      about.className = "menu-about";
      about.textContent = spec.about;
      menu.append(about);
    }
    for (const action of spec.actions) {
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", "menuitem");
      item.dataset.action = action.id;
      item.textContent = action.label;
      item.onclick = () => {
        const chosen = pick;
        close();
        chosen?.(action.id);
      };
      menu.append(item);
    }
    menu.setAttribute("aria-label", spec.title);
    menu.hidden = false;
    // Keep the whole menu on the page.
    const gap = 8;
    menu.style.left =
      Math.max(
        gap,
        Math.min(spec.x, window.innerWidth - menu.offsetWidth - gap),
      ) + "px";
    menu.style.top =
      Math.max(
        gap,
        Math.min(spec.y, window.innerHeight - menu.offsetHeight - gap),
      ) + "px";
    pick = choose;
    menu.querySelector("button")?.focus({ preventScroll: true });
  }

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (menu.hidden || menu.contains(event.target)) return;
      swallowing = event.button === 0;
      close(false);
    },
    true,
  );
  for (const type of ["pointerup", "pointercancel"])
    document.addEventListener(
      type,
      () => setTimeout(() => (swallowing = false)),
      true,
    );
  window.addEventListener("blur", () => close(false));
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll("button")],
      at = items.indexOf(document.activeElement);
    if (event.code === "Escape") close();
    else if (event.code === "ArrowDown")
      items[(at + 1) % items.length]?.focus();
    else if (event.code === "ArrowUp")
      items[(at - 1 + items.length) % items.length]?.focus();
    else return;
    event.preventDefault();
  });
  menu.addEventListener("contextmenu", (event) => event.preventDefault());

  return {
    open,
    close,
    // A press on the park must not act while the menu is up or being dismissed.
    busy: () => !menu.hidden || swallowing,
  };
}
